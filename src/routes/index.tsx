import { queryOptions, useSuspenseQuery } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import { useCallback, useEffect, useRef, useState } from "react";
import {
  ArrowRight,
  ExternalLink,
  Gamepad2,
  Gift,
  MapPin,
  MessageCircle,
  Mic,
  Radio,
  Search,
  Star,
  Tag,
  X,
} from "lucide-react";
import cholulaHeroImg from "@/assets/cholula-hero.jpg";
import { BottomAppDock, TopNavigation, type MobileTabId } from "@/components/AppChrome";
import { B2BSection } from "@/components/B2BSection";
import { BusinessMicrositeSheet } from "@/components/BusinessMicrositeSheet";
import { RewardWheelSheet } from "@/components/RewardWheelSheet";
import { Button } from "@/components/ui/button";
import { LIVE_SHOW_CSV_URL, RALLY_GAME_URL } from "@/config";
import {
  buildBusinessWhatsAppUrl,
  CATEGORIES,
  filterBusinesses,
  type Category,
  type LocalBusiness,
} from "@/data/directory";
import { fetchLiveBusinesses } from "@/data/liveDirectory";

interface LiveShowConfig {
  active: boolean;
  title: string;
  embedUrl: string;
  participateUrl: string;
}

function extractYouTubeEmbedUrl(rawUrl: string): string {
  const clean = rawUrl.trim();
  if (!clean) return "";

  const patterns = [
    /(?:youtube\.com\/watch\?v=|youtu\.be\/|youtube\.com\/live\/|youtube\.com\/embed\/)([a-zA-Z0-9_-]{11})/,
  ];

  for (const regex of patterns) {
    const match = clean.match(regex);
    if (match?.[1]) {
      return `https://www.youtube.com/embed/${match[1]}?autoplay=0&rel=0`;
    }
  }

  return "";
}

function parseLiveShowCsv(csvText: string): LiveShowConfig | null {
  const lines = csvText
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean);

  if (lines.length <= 1) return null;

  const cols = lines[1]
    .split(/,(?=(?:(?:[^"]*"){2})*[^"]*$)/)
    .map((cell) => cell.replace(/^"|"$/g, "").trim());

  const status = (cols[0] || "").toUpperCase();
  const active = status === "SI" || status === "SÍ" || status === "TRUE" || status === "1" || status === "EN VIVO";
  const title = cols[1] || "Programa en Vivo · Mi Publiciudad";
  const embedUrl = extractYouTubeEmbedUrl(cols[2] || "");
  const participateUrl = cols[3] || "";

  if (!active || !embedUrl) return null;

  return { active, title, embedUrl, participateUrl };
}

const directoryQueryOptions = queryOptions({
  queryKey: ["google-sheet-directory"],
  queryFn: ({ signal }) => fetchLiveBusinesses(globalThis.fetch, signal),
  staleTime: 5 * 60 * 1000,
  gcTime: 30 * 60 * 1000,
  retry: false,
  refetchOnWindowFocus: false,
});

export const Route = createFileRoute("/")({
  loader: ({ context }) => context.queryClient.ensureQueryData(directoryQueryOptions),
  errorComponent: () => (
    <main className="flex min-h-screen items-center justify-center bg-background px-4 text-center">
      <div>
        <h1 className="font-display text-2xl font-bold">No pudimos cargar Mi Publiciudad</h1>
        <p className="mt-2 text-sm text-muted-foreground">Inténtalo de nuevo en unos momentos.</p>
      </div>
    </main>
  ),
  notFoundComponent: () => (
    <main className="flex min-h-screen items-center justify-center bg-background px-4 text-center">
      <h1 className="font-display text-2xl font-bold">No encontramos esta página</h1>
    </main>
  ),
  head: () => ({
    meta: [
      { title: "Mi Publiciudad — Comunidad de emprendimientos locales" },
      {
        name: "description",
        content:
          "Descubre y gana promociones exclusivas en tus comercios locales dentro de tu localidad, escucha Radio Mi Publiciudad en vivo y gana premios jugando.",
      },
      {
        property: "og:title",
        content: "Mi Publiciudad — Lo mejor de tu ciudad al alcance de tu mano",
      },
      {
        property: "og:description",
        content:
          "Descubre y gana promociones exclusivas en tus comercios locales dentro de tu localidad.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Index,
});

function Index() {
  const { data: businesses } = useSuspenseQuery(directoryQueryOptions);
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState<Category>("Todos");
  const [selectedBusiness, setSelectedBusiness] = useState<LocalBusiness | null>(null);
  const [wheelOpen, setWheelOpen] = useState(false);
  const [activeTab, setActiveTab] = useState<MobileTabId>("inicio");
  const [isRadioPlaying, setIsRadioPlaying] = useState(false);
  const [radioHighlighted, setRadioHighlighted] = useState(false);
  const [liveShow, setLiveShow] = useState<LiveShowConfig | null>(null);
  const [showLivePlayer, setShowLivePlayer] = useState(false);

  const searchInputRef = useRef<HTMLInputElement | null>(null);
  const toggleRadio = useCallback(() => setIsRadioPlaying((prev) => !prev), []);

  useEffect(() => {
    if (!LIVE_SHOW_CSV_URL) return;

    let cancelled = false;

    fetch(LIVE_SHOW_CSV_URL)
      .then((res) => (res.ok ? res.text() : ""))
      .then((csvText) => {
        if (cancelled || !csvText) return;
        const parsed = parseLiveShowCsv(csvText);
        setLiveShow(parsed);
      })
      .catch(() => {
        // Ignora si no hay transmisión activa
      });

    return () => {
      cancelled = true;
    };
  }, []);

  const filteredBusinesses = filterBusinesses(businesses, searchQuery, selectedCategory);

  const scrollToSection = (sectionId: string) => {
    if (sectionId === "radio-local") {
      setIsRadioPlaying(true);
      setRadioHighlighted(true);
      window.setTimeout(() => setRadioHighlighted(false), 1800);
      return;
    }
    const el = document.getElementById(sectionId);
    if (el) {
      el.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  };

  const handleMobileTab = (tab: MobileTabId) => {
    setActiveTab(tab);
    if (tab === "inicio") {
      window.scrollTo({ top: 0, behavior: "smooth" });
      return;
    }
    if (tab === "explorar") {
      const dir = document.getElementById("directorio");
      dir?.scrollIntoView({ behavior: "smooth", block: "start" });
      window.setTimeout(() => searchInputRef.current?.focus(), 350);
      return;
    }
    if (tab === "jugar") {
      scrollToSection("juega-y-gana");
      return;
    }
    if (tab === "radio") {
      setIsRadioPlaying((prev) => !prev);
      setRadioHighlighted(true);
      window.setTimeout(() => setRadioHighlighted(false), 1800);
    }
  };

  const handleOpenLiveStream = () => {
    setIsRadioPlaying(false);
    setShowLivePlayer(true);
  };

  return (
    <div id="inicio" className="min-h-screen bg-background pb-32 text-foreground">
      <TopNavigation onNavigateSection={scrollToSection} />

      <main>
        <section className="relative overflow-hidden bg-navy text-navy-foreground">
          <img
            src={cholulaHeroImg}
            alt="Panorámica de la comunidad de emprendimientos locales Mi Publiciudad"
            className="absolute inset-0 h-full w-full object-cover opacity-55"
          />
          <div
            aria-hidden="true"
            className="absolute inset-0 bg-gradient-to-b from-navy/55 via-navy/68 to-navy/95"
          />

          <div className="relative mx-auto max-w-6xl px-4 pt-6 pb-8 md:px-6 md:pt-12 md:pb-12">
            <p className="inline-flex items-center gap-1.5 rounded-full bg-navy-muted/85 px-3 py-1 text-xs font-semibold text-reward">
              <MapPin className="h-3.5 w-3.5" />
              Comunidad de emprendimientos locales
            </p>

            <h1 className="mt-3 max-w-2xl font-display text-2xl font-extrabold leading-[1.15] tracking-tight sm:text-4xl md:text-5xl">
              Lo mejor de tu ciudad al alcance de tu mano.
            </h1>

            <p className="mt-2.5 max-w-2xl text-sm leading-relaxed text-navy-foreground/85 sm:text-base">
              Descubre y gana promociones exclusivas en tus comercios locales dentro de tu
              localidad.
            </p>

            <div className="mt-5 max-w-2xl">
              <div className="relative flex items-center rounded-2xl bg-card p-1.5 shadow-lg ring-1 ring-border/20">
                <Search className="ml-3 h-5 w-5 shrink-0 text-muted-foreground" />
                <input
                  ref={searchInputRef}
                  type="search"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Buscar cafés, inglés, dentista, boneless..."
                  aria-label="Buscar comercios o promociones en tu localidad"
                  className="h-11 w-full bg-transparent px-3 text-sm text-foreground placeholder:text-muted-foreground focus:outline-hidden"
                />
                {searchQuery ? (
                  <button
                    type="button"
                    onClick={() => setSearchQuery("")}
                    aria-label="Limpiar búsqueda"
                    className="mr-1 flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-muted-foreground cursor-pointer hover:bg-muted"
                  >
                    <X className="h-4 w-4" />
                  </button>
                ) : null}
              </div>
            </div>

            <div
              role="tablist"
              aria-label="Filtrar por categoría"
              className="-mx-4 mt-4 flex snap-x snap-mandatory gap-2 overflow-x-auto px-4 pb-1 no-scrollbar md:mx-0 md:flex-wrap md:px-0"
            >
              {CATEGORIES.map((category) => {
                const isSelected = selectedCategory === category;
                return (
                  <Button
                    key={category}
                    type="button"
                    role="tab"
                    aria-selected={isSelected}
                    variant={isSelected ? "pillActive" : "pill"}
                    size="sm"
                    onClick={() => setSelectedCategory(category)}
                    className="h-9 shrink-0 snap-start px-4 text-xs sm:text-sm"
                  >
                    {category}
                  </Button>
                );
              })}
            </div>
          </div>
        </section>

        {liveShow ? (
          <section id="programa-en-vivo" className="mx-auto max-w-6xl px-4 pt-6 md:px-6 md:pt-8">
            <div className="overflow-hidden rounded-2xl border-2 border-red-500/70 bg-gradient-to-r from-red-950 via-navy to-navy p-4 text-white shadow-xl sm:p-6">
              <div className="flex flex-col justify-between gap-4 md:flex-row md:items-center">
                <div className="min-w-0">
                  <div className="inline-flex items-center gap-2 rounded-full bg-red-600 px-3 py-1 text-[11px] font-extrabold uppercase tracking-wider text-white">
                    <span className="h-2 w-2 rounded-full bg-white animate-ping" />
                    Transmisión en Vivo Ahora
                  </div>
                  <h2 className="mt-2 font-display text-lg font-extrabold leading-snug sm:text-2xl">
                    {liveShow.title}
                  </h2>
                  <p className="mt-1 text-xs text-white/80 sm:text-sm">
                    Escucha la cabina en vivo, manda tus saludos o participa en las trivias por
                    cupones al instante.
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2.5 shrink-0">
                  <button
                    type="button"
                    onClick={handleOpenLiveStream}
                    className="inline-flex h-11 items-center gap-2 rounded-xl bg-red-600 px-4 text-xs font-extrabold text-white shadow-md cursor-pointer transition-transform active:scale-95 hover:bg-red-500 sm:text-sm"
                  >
                    <Radio className="h-4 w-4" />
                    <span>{showLivePlayer ? "Reproductor Abierto" : "Escuchar / Ver en Vivo"}</span>
                  </button>

                  {liveShow.participateUrl ? (
                    <a
                      href={liveShow.participateUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex h-11 items-center gap-2 rounded-xl border border-reward/50 bg-reward px-4 text-xs font-extrabold text-reward-foreground shadow-md transition-transform active:scale-95 hover:bg-reward/90 sm:text-sm"
                    >
                      <Mic className="h-4 w-4" />
                      <span>Mandar Voz / Participar</span>
                      <ExternalLink className="h-3.5 w-3.5" />
                    </a>
                  ) : null}
                </div>
              </div>

              {showLivePlayer ? (
                <div className="mt-4 overflow-hidden rounded-xl border border-white/15 bg-black">
                  <div className="aspect-video w-full">
                    <iframe
                      src={liveShow.embedUrl}
                      title={liveShow.title}
                      allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                      allowFullScreen
                      className="h-full w-full border-0"
                    />
                  </div>
                </div>
              ) : null}
            </div>
          </section>
        ) : null}

        <section id="juega-y-gana" className="bg-surface-subtle py-8 md:py-12">
          <div className="mx-auto max-w-6xl px-4 md:px-6">
            <h2 className="font-display text-xl font-extrabold tracking-tight text-foreground sm:text-2xl md:text-3xl">
              Zona Juega y Gana
            </h2>
            <p className="mt-1 text-xs text-muted-foreground sm:text-sm">
              Diviértete descubriendo tu ciudad y desbloquea cupones al instante.
            </p>

            <div className="mt-5 grid gap-4 md:grid-cols-2">
              <div className="app-card flex flex-col justify-between overflow-hidden bg-navy p-5 text-navy-foreground sm:p-6">
                <div>
                  <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-primary text-primary-foreground">
                    <Gamepad2 className="h-5 w-5" />
                  </div>
                  <h3 className="mt-4 font-display text-xl font-extrabold">Rally Mi Publiciudad</h3>
                  <p className="mt-1.5 text-sm leading-relaxed text-navy-foreground/80">
                    Recorre el tablero local, supera retos rápidos y desbloquea cupones reales en
                    emprendimientos aliados.
                  </p>
                </div>
                <div className="mt-5">
                  <Button
                    variant="reward"
                    size="lg"
                    className="h-11 w-full rounded-xl text-sm sm:w-auto"
                    asChild
                  >
                    <a href={RALLY_GAME_URL} target="_blank" rel="noreferrer">
                      Jugar Ahora
                      <ArrowRight className="h-4 w-4" />
                    </a>
                  </Button>
                </div>
              </div>

              <div className="app-card flex flex-col justify-between overflow-hidden bg-primary p-5 text-primary-foreground sm:p-6">
                <div>
                  <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-reward text-reward-foreground">
                    <Gift className="h-5 w-5" />
                  </div>
                  <h3 className="mt-4 font-display text-xl font-extrabold">
                    Ruleta de Recompensas
                  </h3>
                  <p className="mt-1.5 text-sm leading-relaxed text-primary-foreground/85">
                    Gira la ruleta una vez y gana descuentos reales como 2x1 en café, 10% en
                    papelería o una clase muestra gratis.
                  </p>
                </div>
                <div className="mt-5">
                  <Button
                    variant="reward"
                    size="lg"
                    onClick={() => setWheelOpen(true)}
                    className="h-11 w-full rounded-xl text-sm sm:w-auto"
                  >
                    Girar Ruleta Gratis
                    <ArrowRight className="h-4 w-4" />
                  </Button>
                </div>
              </div>
            </div>
          </div>
        </section>

        <section id="directorio" className="mx-auto max-w-6xl px-4 py-8 md:px-6 md:py-12">
          <div className="flex items-end justify-between gap-3">
            <div>
              <h2 className="font-display text-xl font-extrabold tracking-tight text-foreground sm:text-2xl md:text-3xl">
                Recomendados de la Semana
              </h2>
              <p className="mt-1 text-xs text-muted-foreground sm:text-sm">
                {filteredBusinesses.length}{" "}
                {filteredBusinesses.length === 1
                  ? "emprendimiento aliado"
                  : "emprendimientos aliados"}{" "}
                en tu localidad
                <span className="md:hidden"> · desliza para explorar</span>
              </p>
            </div>
            {(searchQuery || selectedCategory !== "Todos") && (
              <button
                type="button"
                onClick={() => {
                  setSearchQuery("");
                  setSelectedCategory("Todos");
                }}
                className="shrink-0 text-xs font-semibold text-primary cursor-pointer hover:underline"
              >
                Ver todos
              </button>
            )}
          </div>

          {filteredBusinesses.length === 0 ? (
            <div className="app-card mt-5 p-8 text-center">
              <p className="font-display text-base font-bold text-foreground">
                No encontramos comercios con ese filtro
              </p>
              <p className="mt-1 text-sm text-muted-foreground">
                Prueba otra palabra clave o explora todas las categorías locales.
              </p>
              <Button
                variant="default"
                size="sm"
                className="mt-4 rounded-full"
                onClick={() => {
                  setSearchQuery("");
                  setSelectedCategory("Todos");
                }}
              >
                Mostrar todos los comercios
              </Button>
            </div>
          ) : (
            <div className="-mx-4 mt-5 flex snap-x snap-mandatory gap-4 overflow-x-auto px-4 pb-3 no-scrollbar md:mx-0 md:grid md:grid-cols-2 md:overflow-visible md:px-0 lg:grid-cols-3">
              {filteredBusinesses.map((biz) => (
                <article
                  key={biz.id}
                  className="app-card flex w-[82vw] max-w-[330px] shrink-0 snap-start flex-col overflow-hidden transition-transform duration-200 active:scale-[0.99] md:w-auto md:max-w-none"
                >
                  <div className="relative aspect-[16/10] w-full overflow-hidden bg-muted">
                    <img
                      src={biz.coverImage}
                      alt={biz.name}
                      loading="lazy"
                      className="h-full w-full object-cover"
                    />
                    <span className="absolute left-3 top-3 rounded-full bg-navy/85 px-2.5 py-1 text-[11px] font-semibold text-navy-foreground backdrop-blur-xs">
                      {biz.category}
                    </span>
                    <span className="absolute right-3 top-3 inline-flex items-center gap-1 rounded-full bg-card/95 px-2.5 py-1 text-xs font-bold text-foreground shadow-xs">
                      <Star className="h-3.5 w-3.5 fill-reward text-reward" />
                      {biz.rating.toFixed(1)}
                    </span>
                  </div>

                  <div className="flex flex-1 flex-col p-4">
                    <div className="inline-flex w-fit items-center gap-1 rounded-full bg-reward-soft px-2.5 py-1 text-[11px] font-bold text-reward-foreground">
                      <Tag className="h-3 w-3 text-reward" />
                      {biz.promoTag}
                    </div>

                    <h3 className="mt-2.5 font-display text-lg font-bold leading-snug text-foreground">
                      {biz.name}
                    </h3>
                    <p className="mt-1 flex-1 text-xs leading-relaxed text-muted-foreground sm:text-sm">
                      {biz.shortDescription}
                    </p>

                    <div className="mt-4 grid grid-cols-2 gap-2">
                      <Button variant="whatsapp" size="sm" className="h-10 rounded-xl text-xs" asChild>
                        <a href={buildBusinessWhatsAppUrl(biz)} target="_blank" rel="noreferrer">
                          <MessageCircle className="h-3.5 w-3.5" />
                          Pedir por WhatsApp
                        </a>
                      </Button>
                      <Button
                        variant="outline"
                        size="sm"
                        className="h-10 rounded-xl text-xs font-semibold"
                        onClick={() => setSelectedBusiness(biz)}
                      >
                        Ver Micrositio
                      </Button>
                    </div>
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>

        <B2BSection />
      </main>

      <BusinessMicrositeSheet
        business={selectedBusiness}
        onClose={() => setSelectedBusiness(null)}
      />
      <RewardWheelSheet open={wheelOpen} onOpenChange={setWheelOpen} />

      <BottomAppDock
        activeTab={activeTab}
        onSelectTab={handleMobileTab}
        isRadioPlaying={isRadioPlaying}
        onToggleRadio={toggleRadio}
        radioHighlighted={radioHighlighted}
      />
    </div>
  );
}
