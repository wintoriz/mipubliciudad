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
  Sparkles,
  Star,
  Tag,
  X,
} from "lucide-react";
import {
  BottomAppDock,
  TopHeroRadioPlayer,
  TopNavigation,
  type MobileTabId,
} from "@/components/AppChrome";
import { B2BSection } from "@/components/B2BSection";
import { BusinessMicrositeSheet } from "@/components/BusinessMicrositeSheet";
import { CommunityCarousel } from "@/components/CommunityCarousel";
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
  const active =
    status === "SI" ||
    status === "SÍ" ||
    status === "TRUE" ||
    status === "1" ||
    status === "EN VIVO";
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
  const hasActiveFilter = searchQuery.trim().length > 0 || selectedCategory !== "Todos";

  const scrollToSection = (sectionId: string) => {
    if (sectionId === "radio-local") {
      const radioEl = document.getElementById("radio-local");
      radioEl?.scrollIntoView({ behavior: "smooth", block: "start" });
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
      const searchBox = document.getElementById("buscador-local");
      searchBox?.scrollIntoView({ behavior: "smooth", block: "start" });
      window.setTimeout(() => searchInputRef.current?.focus(), 350);
      return;
    }
    if (tab === "jugar") {
      scrollToSection("juega-y-gana");
      return;
    }
    if (tab === "radio") {
      const radioEl = document.getElementById("radio-local");
      radioEl?.scrollIntoView({ behavior: "smooth", block: "start" });
      setIsRadioPlaying((prev) => !prev);
      setRadioHighlighted(true);
      window.setTimeout(() => setRadioHighlighted(false), 1800);
    }
  };

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const dir = document.getElementById("directorio");
    dir?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  const handleOpenLiveStream = () => {
    setIsRadioPlaying(false);
    setShowLivePlayer(true);
  };

  return (
    <div id="inicio" className="min-h-screen bg-background pb-28 text-foreground md:pb-12">
      {/* 1. Barra superior con clima en vivo de San Pedro Cholula */}
      <TopNavigation onNavigateSection={scrollToSection} />

      <main>
        {/* 2. Reproductor principal grande arriba */}
        <TopHeroRadioPlayer
          isRadioPlaying={isRadioPlaying}
          onToggleRadio={toggleRadio}
          radioHighlighted={radioHighlighted}
        />

        {/* 3. Transmisión en vivo OBS / YouTube (solo aparece si está activa en Sheets) */}
        {liveShow ? (
          <section id="programa-en-vivo" className="mx-auto max-w-6xl px-3 pt-4 md:px-6">
            <div className="overflow-hidden rounded-3xl border-2 border-red-500/70 bg-gradient-to-r from-red-950 via-navy to-navy p-4 text-white shadow-xl sm:p-6">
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

                <div className="flex shrink-0 flex-wrap items-center gap-2.5">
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

        {/* 4. Carrusel dinámico de patrocinadores, eventos gratuitos y avisos temporales */}
        <CommunityCarousel onNavigateSection={scrollToSection} />

        {/* 5. Buscador minimalista con retroalimentación visual inmediata */}
        <section id="buscador-local" className="mx-auto max-w-6xl px-3 pt-5 md:px-6 md:pt-7">
          <form onSubmit={handleSearchSubmit} className="relative">
            <div className="flex items-center rounded-2xl border border-border bg-card p-1.5 shadow-sm focus-within:border-primary focus-within:ring-2 focus-within:ring-primary/20">
              <Search className="ml-3 h-5 w-5 shrink-0 text-muted-foreground" />
              <input
                ref={searchInputRef}
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="¿Qué buscas hoy? Cafés, inglés, snacks, servicios..."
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
              <Button
                type="submit"
                size="sm"
                className="h-10 shrink-0 rounded-xl px-4 text-xs font-bold sm:text-sm"
              >
                Buscar
              </Button>
            </div>
          </form>

          {/* Barra de resultados instantánea al escribir o filtrar */}
          {hasActiveFilter ? (
            <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-primary/25 bg-brand-soft/60 px-4 py-2.5 text-xs sm:text-sm">
              <div className="flex items-center gap-2 font-semibold text-foreground">
                <MapPin className="h-4 w-4 shrink-0 text-primary" />
                <span>
                  {filteredBusinesses.length === 0
                    ? `Sin resultados en el directorio para "${searchQuery || selectedCategory}"`
                    : `Mostrando ${filteredBusinesses.length} ${
                        filteredBusinesses.length === 1 ? "resultado" : "resultados"
                      } abajo en el Directorio`}
                  {searchQuery.trim() ? ` para "${searchQuery.trim()}"` : ""}
                </span>
              </div>
              <div className="flex items-center gap-3">
                {filteredBusinesses.length > 0 ? (
                  <button
                    type="button"
                    onClick={() =>
                      document.getElementById("directorio")?.scrollIntoView({ behavior: "smooth" })
                    }
                    className="font-bold text-primary cursor-pointer hover:underline"
                  >
                    Ir a resultados ↓
                  </button>
                ) : null}
                <button
                  type="button"
                  onClick={() => {
                    setSearchQuery("");
                    setSelectedCategory("Todos");
                  }}
                  className="font-semibold text-muted-foreground cursor-pointer hover:text-foreground"
                >
                  Limpiar
                </button>
              </div>
            </div>
          ) : null}

          <div
            role="tablist"
            aria-label="Filtrar por categoría"
            className="-mx-3 mt-3.5 flex snap-x snap-mandatory gap-2 overflow-x-auto px-3 pb-1 no-scrollbar md:mx-0 md:flex-wrap md:px-0"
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
        </section>

        {/* 6. Zona de Juegos (tarjetas visuales directas y minimalistas) */}
        <section id="juega-y-gana" className="mx-auto max-w-6xl px-3 pt-7 md:px-6 md:pt-10">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="font-display text-xl font-extrabold tracking-tight text-foreground sm:text-2xl">
                Juega y Gana Premios
              </h2>
              <p className="mt-0.5 text-xs text-muted-foreground sm:text-sm">
                Gana cupones reales para canjear hoy en negocios locales.
              </p>
            </div>
          </div>

          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            {/* Tarjeta visual Rally */}
            <a
              href={RALLY_GAME_URL}
              target="_blank"
              rel="noreferrer"
              className="group relative flex min-h-[168px] flex-col justify-between overflow-hidden rounded-3xl bg-gradient-to-br from-navy via-navy-muted to-slate-900 p-5 text-white shadow-md transition-transform active:scale-[0.99] hover:shadow-lg sm:p-6"
            >
              <Gamepad2
                aria-hidden="true"
                className="pointer-events-none absolute -right-4 -bottom-4 h-36 w-36 text-white/10 transition-transform duration-300 group-hover:scale-110"
              />
              <div className="relative z-10 flex items-center justify-between">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-reward/20 px-3 py-1 text-[11px] font-extrabold uppercase tracking-wide text-reward">
                  <Sparkles className="h-3.5 w-3.5" />
                  Tablero Interactivo
                </span>
                <span className="flex h-10 w-10 items-center justify-center rounded-2xl bg-white/10 text-white">
                  <Gamepad2 className="h-5 w-5" />
                </span>
              </div>

              <div className="relative z-10 mt-6 flex items-end justify-between gap-3">
                <div>
                  <h3 className="font-display text-xl font-extrabold sm:text-2xl">
                    Rally Mi Publiciudad
                  </h3>
                  <p className="mt-0.5 text-xs text-white/80">
                    Avanza casillas y desbloquea premios locales
                  </p>
                </div>
                <span className="inline-flex h-10 shrink-0 items-center gap-1.5 rounded-full bg-reward px-4 text-xs font-extrabold text-reward-foreground shadow-sm">
                  Jugar
                  <ArrowRight className="h-3.5 w-3.5" />
                </span>
              </div>
            </a>

            {/* Tarjeta visual Ruleta */}
            <button
              type="button"
              onClick={() => setWheelOpen(true)}
              className="group relative flex min-h-[168px] flex-col justify-between overflow-hidden rounded-3xl bg-gradient-to-br from-primary via-blue-600 to-indigo-700 p-5 text-left text-white shadow-md cursor-pointer transition-transform active:scale-[0.99] hover:shadow-lg sm:p-6"
            >
              <Gift
                aria-hidden="true"
                className="pointer-events-none absolute -right-4 -bottom-4 h-36 w-36 text-white/15 transition-transform duration-300 group-hover:scale-110"
              />
              <div className="relative z-10 flex w-full items-center justify-between">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-white/20 px-3 py-1 text-[11px] font-extrabold uppercase tracking-wide text-white">
                  <Gift className="h-3.5 w-3.5" />
                  Cupón al Instante
                </span>
                <span className="flex h-10 w-10 items-center justify-center rounded-2xl bg-reward text-reward-foreground">
                  <Gift className="h-5 w-5" />
                </span>
              </div>

              <div className="relative z-10 mt-6 flex w-full items-end justify-between gap-3">
                <div>
                  <h3 className="font-display text-xl font-extrabold sm:text-2xl">
                    Ruleta de Recompensas
                  </h3>
                  <p className="mt-0.5 text-xs text-white/85">
                    Gira gratis y gana 2x1 o descuentos directos
                  </p>
                </div>
                <span className="inline-flex h-10 shrink-0 items-center gap-1.5 rounded-full bg-white px-4 text-xs font-extrabold text-primary shadow-sm">
                  Girar
                  <ArrowRight className="h-3.5 w-3.5" />
                </span>
              </div>
            </button>
          </div>
        </section>

        {/* 7. Recomendados de la Semana y Directorio Local */}
        <section id="directorio" className="mx-auto max-w-6xl px-3 py-8 md:px-6 md:py-10">
          <div className="flex items-end justify-between gap-3">
            <div>
              <h2 className="font-display text-xl font-extrabold tracking-tight text-foreground sm:text-2xl">
                {hasActiveFilter ? "Resultados de tu búsqueda" : "Recomendados de la Semana"}
              </h2>
              <p className="mt-0.5 text-xs text-muted-foreground sm:text-sm">
                {filteredBusinesses.length}{" "}
                {filteredBusinesses.length === 1
                  ? "emprendimiento aliado"
                  : "emprendimientos aliados"}{" "}
                en tu localidad
                <span className="md:hidden"> · desliza para explorar</span>
              </p>
            </div>
            {hasActiveFilter ? (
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
            ) : null}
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
            <div className="-mx-3 mt-5 flex snap-x snap-mandatory gap-4 overflow-x-auto px-3 pb-3 no-scrollbar md:mx-0 md:grid md:grid-cols-2 md:overflow-visible md:px-0 lg:grid-cols-3">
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
                      <Button
                        variant="whatsapp"
                        size="sm"
                        className="h-10 rounded-xl text-xs"
                        asChild
                      >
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

      {/* 8. Barra inferior limpia */}
      <BottomAppDock activeTab={activeTab} onSelectTab={handleMobileTab} />
    </div>
  );
}
