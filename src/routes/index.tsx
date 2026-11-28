import { queryOptions, useSuspenseQuery } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import { useCallback, useRef, useState } from "react";
import {
  ArrowRight,
  Gamepad2,
  Gift,
  MapPin,
  MessageCircle,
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
import { RALLY_GAME_URL } from "@/config";
import {
  buildBusinessWhatsAppUrl,
  CATEGORIES,
  filterBusinesses,
  type Category,
  type LocalBusiness,
} from "@/data/directory";
import { fetchLiveBusinesses } from "@/data/liveDirectory";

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
      { title: "Mi Publiciudad — Directorio Local, Premios y Radio en Cholula y Puebla" },
      {
        name: "description",
        content:
          "Descubre comercios locales, promociones exclusivas en San Pedro Cholula y Puebla, escucha Radio Mi Publiciudad en vivo y gana premios jugando.",
      },
      {
        property: "og:title",
        content: "Mi Publiciudad — Todo lo mejor de Cholula y Puebla",
      },
      {
        property: "og:description",
        content:
          "Directorio local interactivo, cupones de descuento, Ruleta de Recompensas y radio comunitaria en vivo.",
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

  const searchInputRef = useRef<HTMLInputElement | null>(null);
  const toggleRadio = useCallback(() => setIsRadioPlaying((prev) => !prev), []);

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

  return (
    <div id="inicio" className="min-h-screen bg-background pb-32 text-foreground">
      <TopNavigation onNavigateSection={scrollToSection} />

      <main>
        <section className="relative overflow-hidden bg-navy text-navy-foreground">
          <img
            src={cholulaHeroImg}
            alt="Atardecer en San Pedro Cholula con la Gran Pirámide y el volcán Popocatépetl"
            className="absolute inset-0 h-full w-full object-cover opacity-55"
          />
          <div
            aria-hidden="true"
            className="absolute inset-0 bg-gradient-to-b from-navy/55 via-navy/68 to-navy/95"
          />

          <div className="relative mx-auto max-w-6xl px-4 pt-7 pb-8 md:px-6 md:pt-14 md:pb-14">
            <p className="inline-flex items-center gap-1.5 rounded-full bg-navy-muted/85 px-3 py-1 text-xs font-semibold text-reward">
              <MapPin className="h-3.5 w-3.5" />
              San Pedro Cholula y Puebla
            </p>

            <h1 className="mt-3 max-w-3xl font-display text-3xl font-extrabold leading-[1.1] tracking-tight sm:text-5xl md:text-6xl">
              Todo lo mejor de tu ciudad, en un solo lugar (y más divertido).
            </h1>

            <p className="mt-3 max-w-2xl text-sm leading-relaxed text-navy-foreground/80 sm:text-base md:text-lg">
              Descubre comercios locales, promociones exclusivas en Cholula y Puebla, escucha
              nuestra radio y gana premios jugando.
            </p>

            <div className="mt-6 max-w-2xl">
              <div className="relative flex items-center rounded-2xl bg-card p-1.5 shadow-lg ring-1 ring-border/20">
                <Search className="ml-3 h-5 w-5 shrink-0 text-muted-foreground" />
                <input
                  ref={searchInputRef}
                  type="search"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Buscar cafés, inglés, dentista, boneless..."
                  aria-label="Buscar comercios o promociones en Cholula y Puebla"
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

        <section id="directorio" className="mx-auto max-w-6xl px-4 py-8 md:px-6 md:py-12">
          <div className="flex items-end justify-between gap-3">
            <div>
              <h2 className="font-display text-xl font-extrabold tracking-tight text-foreground sm:text-2xl md:text-3xl">
                Recomendados de la Semana
              </h2>
              <p className="mt-1 text-xs text-muted-foreground sm:text-sm">
                {filteredBusinesses.length}{" "}
                {filteredBusinesses.length === 1 ? "comercio local" : "comercios locales"} en
                Cholula y Puebla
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

        <section id="juega-y-gana" className="bg-surface-subtle py-9 md:py-14">
          <div className="mx-auto max-w-6xl px-4 md:px-6">
            <h2 className="font-display text-xl font-extrabold tracking-tight text-foreground sm:text-2xl md:text-3xl">
              Zona Juega y Gana
            </h2>
            <p className="mt-1 text-xs text-muted-foreground sm:text-sm">
              Diviértete descubriendo San Pedro Cholula y desbloquea cupones al instante.
            </p>

            <div className="mt-5 grid gap-4 md:grid-cols-2">
              <div className="app-card flex flex-col justify-between overflow-hidden bg-navy p-5 text-navy-foreground sm:p-6">
                <div>
                  <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-primary text-primary-foreground">
                    <Gamepad2 className="h-5 w-5" />
                  </div>
                  <h3 className="mt-4 font-display text-xl font-extrabold">Rally Mi Publiciudad</h3>
                  <p className="mt-1.5 text-sm leading-relaxed text-navy-foreground/80">
                    Recorre las casillas de Cholula y Puebla, supera retos rápidos y desbloquea
                    cupones reales en negocios locales.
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
