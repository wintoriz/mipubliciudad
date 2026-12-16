import { useEffect, useMemo, useRef, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import {
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  Gamepad2,
  Sparkles,
  Store,
  TrendingUp,
  Users,
} from "lucide-react";
import { AppChrome } from "@/components/AppChrome";
import { CommunityCarousel } from "@/components/CommunityCarousel";
import { LiveTvSection } from "@/components/LiveTvSection";
import {
  AllyMicrosite,
  JoinInvitationBanner,
  MicrositeModal,
} from "@/components/MicrositeAndPromo";
import {
  DIRECTORY_SHEET_CSV_URL,
  GAMES_SHEET_CSV_URL,
  RADIO_CONTROL_CSV_URL,
  RECOMMENDED_SHEET_CSV_URL,
} from "@/config";

interface GameCardItem {
  order: number;
  title: string;
  subtitle: string;
  imageUrl: string;
  route: string;
}

interface RecommendedItem {
  badge: string;
  title: string;
  subtitle: string;
  imageUrl: string;
  actionUrl: string;
}

interface SearchableAlly extends AllyMicrosite {
  keywords?: string;
}

function parseCsvLine(line: string): string[] {
  return line
    .split(/,(?=(?:(?:[^"]*"){2})*[^"]*$)/)
    .map((cell) => cell.replace(/^"|"$/g, "").trim());
}

function normalizeDriveImageUrl(rawUrl: string): string {
  const url = (rawUrl || "").trim();
  if (!url) return "";
  const match =
    url.match(/drive\.google\.com\/file\/d\/([a-zA-Z0-9_-]+)/) ||
    url.match(/drive\.google\.com\/open\?id=([a-zA-Z0-9_-]+)/) ||
    url.match(/drive\.google\.com\/uc\?(?:export=view&)?id=([a-zA-Z0-9_-]+)/);
  if (match && match[1]) {
    return `https://lh3.googleusercontent.com/d/${match[1]}`;
  }
  return url;
}

function normalizeSearchText(text: string): string {
  return (text || "")
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .trim();
}

export const Route = createFileRoute("/")({
  component: Index,
});

function Index() {
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("Todos");
  const [allies, setAllies] = useState<SearchableAlly[]>([]);
  const [communityMembers, setCommunityMembers] = useState("1,480+");
  const [monthlyVisits, setMonthlyVisits] = useState("6,200+");
  const [games, setGames] = useState<GameCardItem[]>([
    {
      order: 1,
      title: "Rally Cholula",
      subtitle: "Responde y gana cupones al instante",
      imageUrl: "",
      route: "https://wintoriz.github.io/rally-mipubliciudad/",
    },
    {
      order: 2,
      title: "Ruleta de Premios",
      subtitle: "Gira y descubre beneficios locales",
      imageUrl: "",
      route: "#comercios-aliados",
    },
  ]);
  const [recommended, setRecommended] = useState<RecommendedItem[]>([]);
  const [activeMicrosite, setActiveMicrosite] = useState<AllyMicrosite | null>(null);
  const [tvPlayCount, setTvPlayCount] = useState(0);

  const gamesRowRef = useRef<HTMLDivElement | null>(null);

  // Cargar métricas de comunidad desde Control
  useEffect(() => {
    if (!RADIO_CONTROL_CSV_URL) return;
    fetch(RADIO_CONTROL_CSV_URL)
      .then((r) => (r.ok ? r.text() : ""))
      .then((csv) => {
        if (!csv) return;
        const lines = csv.split(/\r?\n/).filter(Boolean);
        for (let i = 1; i < lines.length; i++) {
          const [param, val] = parseCsvLine(lines[i]);
          if (param === "usuarios_comunidad" && val) setCommunityMembers(val);
          if (param === "visitas_mensuales" && val) setMonthlyVisits(val);
        }
      })
      .catch(() => {});
  }, []);

  // Cargar Comercios Aliados + Micrositios desde Google Sheets (soporta encabezados en inglés y español)
  useEffect(() => {
    if (!DIRECTORY_SHEET_CSV_URL) return;
    fetch(DIRECTORY_SHEET_CSV_URL)
      .then((r) => (r.ok ? r.text() : ""))
      .then((csv) => {
        if (!csv) return;
        const lines = csv.split(/\r?\n/).filter(Boolean);
        if (lines.length <= 1) return;

        const headers = parseCsvLine(lines[0]).map((h) => h.toLowerCase());
        const getByNames = (cols: string[], names: string[], fallbackIdx?: number) => {
          for (const name of names) {
            const pos = headers.indexOf(name);
            if (pos >= 0 && cols[pos] !== undefined) return cols[pos];
          }
          if (fallbackIdx !== undefined && cols[fallbackIdx] !== undefined) {
            return cols[fallbackIdx];
          }
          return "";
        };

        const parsed: SearchableAlly[] = [];
        for (let i = 1; i < lines.length; i++) {
          const cols = parseCsvLine(lines[i]);

          const active = getByNames(cols, ["activo", "active"]).toUpperCase();
          if (active && active !== "SI" && active !== "YES" && active !== "TRUE" && active !== "1") continue;

          const name = getByNames(cols, ["name", "nombre"], 1);
          if (!name) continue;

          const rawSlug =
            getByNames(cols, ["slug"]) ||
            name
              .toLowerCase()
              .normalize("NFD")
              .replace(/[\u0300-\u036f]/g, "")
              .replace(/[^a-z0-9]+/g, "-")
              .replace(/^-|-$/g, "");

          const galleryRaw = getByNames(cols, ["galeria_urls", "gallery_urls"]);

          parsed.push({
            slug: rawSlug,
            name,
            category: getByNames(cols, ["category", "categoria"], 2) || "Servicios",
            description: getByNames(cols, ["description", "descripcion"], 4),
            story: getByNames(cols, ["historia_micrositio", "story", "description", "descripcion"], 4),
            address: getByNames(cols, ["address", "direccion"], 5),
            hours: getByNames(cols, ["hours", "horario"], 6),
            whatsapp: getByNames(cols, ["whatsapp"], 7),
            promo: getByNames(cols, ["promo"], 8),
            instagram: getByNames(cols, ["instagram"]),
            facebook: getByNames(cols, ["facebook"]),
            tiktok: getByNames(cols, ["tiktok"]),
            web: getByNames(cols, ["web", "website"]),
            keywords: getByNames(cols, ["palabras_clave", "keywords", "tags"], 3),
            bannerUrl: normalizeDriveImageUrl(
              getByNames(cols, ["banner_micrositio_url", "banner_url", "imagen_url", "image_url"], 9)
            ),
            galleryUrls: galleryRaw
              ? galleryRaw
                  .split("|")
                  .map((u) => normalizeDriveImageUrl(u))
                  .filter(Boolean)
              : [],
          });
        }
        if (parsed.length > 0) setAllies(parsed);
      })
      .catch(() => {});
  }, []);

  // Cargar Portadas de Juegos (pestaña Juegos)
  useEffect(() => {
    if (!GAMES_SHEET_CSV_URL) return;
    fetch(GAMES_SHEET_CSV_URL)
      .then((r) => (r.ok ? r.text() : ""))
      .then((csv) => {
        if (!csv) return;
        const lines = csv.split(/\r?\n/).filter(Boolean);
        const loaded: GameCardItem[] = [];
        for (let i = 1; i < lines.length; i++) {
          const cols = parseCsvLine(lines[i]);
          if ((cols[0] || "").toUpperCase() !== "SI") continue;
          const orderNum = Number(cols[1]);
          loaded.push({
            order: Number.isFinite(orderNum) && orderNum > 0 ? orderNum : i,
            title: cols[2] || "Juego Local",
            subtitle: cols[3] || "",
            imageUrl: normalizeDriveImageUrl(cols[4] || ""),
            route: cols[5] || "#juega-y-gana",
          });
        }
        if (loaded.length > 0) {
          loaded.sort((a, b) => a.order - b.order);
          setGames(loaded);
        }
      })
      .catch(() => {});
  }, []);

  // Cargar Segundo Carrusel: Lo más recomendado (pestaña Recomendados)
  useEffect(() => {
    if (!RECOMMENDED_SHEET_CSV_URL) return;
    fetch(RECOMMENDED_SHEET_CSV_URL)
      .then((r) => (r.ok ? r.text() : ""))
      .then((csv) => {
        if (!csv) return;
        const lines = csv.split(/\r?\n/).filter(Boolean);
        const loaded: RecommendedItem[] = [];
        for (let i = 1; i < lines.length; i++) {
          const cols = parseCsvLine(lines[i]);
          if ((cols[0] || "").toUpperCase() !== "SI") continue;
          loaded.push({
            badge: cols[2] || "Recomendado",
            title: cols[3] || "",
            subtitle: cols[4] || "",
            imageUrl: normalizeDriveImageUrl(cols[5] || ""),
            actionUrl: cols[6] || "#comercios-aliados",
          });
        }
        setRecommended(loaded);
      })
      .catch(() => {});
  }, []);

  const categories = useMemo(() => {
    const base = ["Todos", "Servicios", "Educación", "Cafeterías"];
    const dynamic = Array.from(new Set(allies.map((a) => a.category).filter(Boolean)));
    return Array.from(new Set([...base, ...dynamic]));
  }, [allies]);

  const filteredAllies = useMemo(() => {
    const q = normalizeSearchText(searchQuery);
    return allies.filter((ally) => {
      const matchesCat =
        q.length > 0 ||
        selectedCategory === "Todos" ||
        ally.category.toLowerCase() === selectedCategory.toLowerCase();

      if (!q) return matchesCat;

      const searchableBlob = normalizeSearchText(
        [
          ally.name,
          ally.category,
          ally.description,
          ally.story,
          ally.promo,
          ally.address,
          ally.keywords || "",
        ].join(" ")
      );

      return matchesCat && searchableBlob.includes(q);
    });
  }, [allies, selectedCategory, searchQuery]);

  const navigateToSection = (sectionId: string) => {
    const el = document.getElementById(sectionId);
    if (el) {
      el.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  };

  const handleSearchChange = (value: string) => {
    setSearchQuery(value);
    if (value.trim().length >= 2) {
      const el = document.getElementById("comercios-aliados");
      if (el) {
        const rect = el.getBoundingClientRect();
        if (rect.top > window.innerHeight * 0.65) {
          el.scrollIntoView({ behavior: "smooth", block: "start" });
        }
      }
    }
  };

  const openMicrositeBySlug = (slug: string) => {
    const found = allies.find(
      (a) => a.slug.toLowerCase() === slug.trim().toLowerCase()
    );
    if (found) {
      setActiveMicrosite(found);
    } else {
      navigateToSection("comercios-aliados");
    }
  };

  return (
    <AppChrome
      searchQuery={searchQuery}
      onSearchChange={handleSearchChange}
      onNavigateSection={navigateToSection}
      externalPauseSignal={tvPlayCount}
    >
      {/* 1. BANNER PRINCIPAL LIMPIO */}
      <CommunityCarousel onOpenMicrosite={openMicrositeBySlug} />

      {/* 1.5 INDICADOR DE COMUNIDAD ACTIVA */}
      <section aria-label="Comunidad en cifras" className="mx-auto max-w-6xl px-3 pt-4 md:px-6">
        <div className="grid grid-cols-3 gap-2 rounded-2xl border border-border bg-card p-3 text-center shadow-xs sm:gap-4 sm:p-4">
          <div className="flex flex-col items-center justify-center">
            <div className="flex items-center gap-1 text-primary">
              <Users className="h-4 w-4" />
              <span className="font-display text-base font-extrabold sm:text-xl">
                {communityMembers}
              </span>
            </div>
            <span className="text-[11px] font-semibold text-muted-foreground sm:text-xs">
              Vecinos en la App
            </span>
          </div>

          <div className="flex flex-col items-center justify-center border-x border-border/70 px-1">
            <div className="flex items-center gap-1 text-amber-500">
              <Store className="h-4 w-4" />
              <span className="font-display text-base font-extrabold text-foreground sm:text-xl">
                {allies.length > 0 ? `${allies.length}+` : "25+"}
              </span>
            </div>
            <span className="text-[11px] font-semibold text-muted-foreground sm:text-xs">
              Comercios Aliados
            </span>
          </div>

          <div className="flex flex-col items-center justify-center">
            <div className="flex items-center gap-1 text-emerald-500">
              <TrendingUp className="h-4 w-4" />
              <span className="font-display text-base font-extrabold text-foreground sm:text-xl">
                {monthlyVisits}
              </span>
            </div>
            <span className="text-[11px] font-semibold text-muted-foreground sm:text-xs">
              Visitas este mes
            </span>
          </div>
        </div>
      </section>

      {/* 2. ¡JUEGA, DESCUBRE Y GANA! */}
      <section id="juega-y-gana" className="mx-auto max-w-6xl px-3 pt-6 md:px-6">
        <div className="mb-3 flex items-center justify-between">
          <h2 className="font-display text-xl font-extrabold text-foreground sm:text-2xl">
            ¡Juega, descubre y gana!
          </h2>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() =>
                gamesRowRef.current?.scrollBy({ left: -260, behavior: "smooth" })
              }
              aria-label="Juegos anteriores"
              className="flex h-8 w-8 items-center justify-center rounded-full border border-border bg-card hover:bg-muted cursor-pointer"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() =>
                gamesRowRef.current?.scrollBy({ left: 260, behavior: "smooth" })
              }
              aria-label="Siguientes juegos"
              className="flex h-8 w-8 items-center justify-center rounded-full border border-border bg-card hover:bg-muted cursor-pointer"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        </div>

        <div
          ref={gamesRowRef}
          className="flex snap-x gap-3 overflow-x-auto pb-2 scrollbar-none"
        >
          {games.map((game, idx) => (
            <button
              key={idx}
              type="button"
              onClick={() => {
                if (game.route.startsWith("http")) {
                  window.open(game.route, "_blank", "noopener,noreferrer");
                } else {
                  navigateToSection(game.route.replace("#", ""));
                }
              }}
              className="group relative h-44 w-64 shrink-0 snap-start overflow-hidden rounded-2xl border border-border bg-blue-700 p-4 text-left text-white shadow-sm cursor-pointer sm:w-72"
            >
              {game.imageUrl && (
                <>
                  <img
                    src={game.imageUrl}
                    alt={game.title}
                    className="absolute inset-0 h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/35 to-transparent" />
                </>
              )}

              <div className="relative z-10 flex h-full flex-col justify-between">
                <span className="inline-flex w-fit items-center gap-1 rounded-full bg-white/20 px-2.5 py-1 text-[11px] font-bold backdrop-blur-sm">
                  <Gamepad2 className="h-3.5 w-3.5" /> Jugar ahora
                </span>
                <div>
                  <h3 className="font-display text-lg font-extrabold leading-tight">
                    {game.title}
                  </h3>
                  {game.subtitle && (
                    <p className="mt-0.5 text-xs text-white/85">{game.subtitle}</p>
                  )}
                </div>
              </div>
            </button>
          ))}
        </div>
      </section>

      {/* 3. LO MÁS RECOMENDADO */}
      <section className="mx-auto max-w-6xl px-3 pt-6 md:px-6">
        <div className="mb-3">
          <h2 className="font-display text-xl font-extrabold text-foreground sm:text-2xl">
            Lo más recomendado
          </h2>
          <p className="text-xs text-muted-foreground">
            Eventos locales, avisos comunitarios y promociones exclusivas en Cholula
          </p>
        </div>

        {recommended.length > 0 ? (
          <div className="flex snap-x gap-3 overflow-x-auto pb-2">
            {recommended.map((item, idx) => (
              <div
                key={idx}
                className="w-72 shrink-0 snap-start overflow-hidden rounded-2xl border border-border bg-card shadow-sm sm:w-80"
              >
                {item.imageUrl && (
                  <div className="aspect-[11/6] w-full bg-muted">
                    <img
                      src={item.imageUrl}
                      alt={item.title}
                      className="h-full w-full object-cover"
                    />
                  </div>
                )}
                <div className="p-4">
                  <span className="inline-flex items-center gap-1 rounded-full bg-primary/10 px-2.5 py-0.5 text-[11px] font-bold text-primary">
                    <Sparkles className="h-3 w-3" /> {item.badge}
                  </span>
                  <h3 className="mt-2 font-display text-base font-extrabold">{item.title}</h3>
                  <p className="mt-1 text-xs text-muted-foreground">{item.subtitle}</p>
                  {item.actionUrl && (
                    <a
                      href={item.actionUrl}
                      target={item.actionUrl.startsWith("http") ? "_blank" : undefined}
                      rel="noreferrer"
                      className="mt-3 inline-flex items-center gap-1 text-xs font-extrabold text-primary hover:underline"
                    >
                      Ver más <ExternalLink className="h-3.5 w-3.5" />
                    </a>
                  )}
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="rounded-2xl border border-dashed border-border bg-card/60 p-5 text-center text-xs text-muted-foreground">
            Agrega eventos, avisos o promociones relámpago en la pestaña <strong>Recomendados</strong> de tu Google Sheets para mostrarlos aquí.
          </div>
        )}
      </section>

      {/* 4. COMERCIOS ALIADOS Y MICROSITIOS */}
      <section id="comercios-aliados" className="mx-auto max-w-6xl px-3 pt-6 md:px-6">
        {searchQuery.trim() && (
          <div className="mb-3 flex items-center justify-between rounded-xl bg-primary/10 px-3.5 py-2 text-xs font-bold text-primary">
            <span>
              {filteredAllies.length === 1
                ? `1 resultado para "${searchQuery}"`
                : `${filteredAllies.length} resultados para "${searchQuery}"`}
            </span>
            <button
              type="button"
              onClick={() => setSearchQuery("")}
              className="underline cursor-pointer"
            >
              Ver todos
            </button>
          </div>
        )}

        <div className="flex snap-x gap-2 overflow-x-auto pb-3">
          {categories.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setSelectedCategory(cat)}
              className={`shrink-0 rounded-full border px-4 py-1.5 text-xs font-extrabold transition-colors cursor-pointer ${
                selectedCategory === cat
                  ? "border-primary bg-primary text-primary-foreground"
                  : "border-border bg-card text-foreground hover:bg-muted"
              }`}
            >
              {cat}
            </button>
          ))}
        </div>

        <div className="mt-2 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {filteredAllies.map((ally) => (
            <div
              key={ally.slug}
              onClick={() => setActiveMicrosite(ally)}
              className="group cursor-pointer overflow-hidden rounded-2xl border border-border bg-card shadow-sm transition-all hover:-translate-y-0.5 hover:shadow-md"
            >
              {ally.bannerUrl && (
                <div className="aspect-[11/6] w-full overflow-hidden bg-muted">
                  <img
                    src={ally.bannerUrl}
                    alt={ally.name}
                    className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                  />
                </div>
              )}

              <div className="p-4">
                <span className="rounded-full bg-primary/10 px-2.5 py-0.5 text-[11px] font-bold text-primary">
                  {ally.category}
                </span>
                <h3 className="mt-2 font-display text-lg font-extrabold text-foreground">
                  {ally.name}
                </h3>
                <p className="mt-1 line-clamp-2 text-xs text-muted-foreground">
                  {ally.description}
                </p>

                {ally.promo && (
                  <p className="mt-2.5 rounded-xl bg-amber-500/10 px-3 py-1.5 text-xs font-bold text-amber-700 dark:text-amber-300">
                    🎁 {ally.promo}
                  </p>
                )}

                <div className="mt-3 flex items-center justify-between border-t border-border/60 pt-2.5 text-xs font-extrabold text-primary">
                  <span>Ver Micrositio y Beneficios</span>
                  <span>→</span>
                </div>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* 5. INVITACIÓN A UNIRSE DESDE $99 AL MES */}
      <div id="unete-section">
        <JoinInvitationBanner />
      </div>

      {/* 6. SECCIÓN TV EN VIVO AL FINAL DEL SCROLL */}
      <LiveTvSection onTvPlayStart={() => setTvPlayCount((c) => c + 1)} />

      {/* MODAL DE MICROSITIO DEL COMERCIO ALIADO */}
      <MicrositeModal
        ally={activeMicrosite}
        onClose={() => setActiveMicrosite(null)}
      />
    </AppChrome>
  );
}
