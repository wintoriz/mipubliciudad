import { useEffect, useState } from "react";
import { Calendar, ChevronLeft, ChevronRight, ExternalLink, Sparkles } from "lucide-react";
import { CAROUSEL_SHEET_CSV_URL } from "@/config";

export interface CarouselSlide {
  badge: string;
  title: string;
  subtitle: string;
  imageUrl: string;
  actionUrl: string;
}

const FALLBACK_SLIDES: CarouselSlide[] = [
  {
    badge: "Patrocinador Fundador",
    title: "Isabel Town Café · 2x1 en Americanos",
    subtitle: "Presenta este cupón de Mi Publiciudad de 9:00 a 11:00 AM.",
    imageUrl: "",
    actionUrl: "#directorio",
  },
  {
    badge: "Patrocinador Fundador",
    title: "Snack Attack Cholula · Topping Gratis",
    subtitle: "En la compra de cualquier helado suave o snack importado.",
    imageUrl: "",
    actionUrl: "#directorio",
  },
  {
    badge: "Convivencia Familiar · Gratis",
    title: "Cartelera Local y Eventos en Cholula",
    subtitle: "Descubre actividades gratuitas, promociones y avisos de tu comunidad.",
    imageUrl: "",
    actionUrl: "#juega-y-gana",
  },
];

function parseCarouselCsv(csvText: string): CarouselSlide[] {
  const lines = csvText
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean);

  if (lines.length <= 1) return [];

  const todayIso = new Date().toISOString().slice(0, 10);
  const slides: CarouselSlide[] = [];

  for (let i = 1; i < lines.length; i++) {
    const cols = lines[i]
      .split(/,(?=(?:(?:[^"]*"){2})*[^"]*$)/)
      .map((cell) => cell.replace(/^"|"$/g, "").trim());

    // Columnas: 0: activo | 1: fecha_fin | 2: etiqueta | 3: titulo | 4: subtitulo | 5: imagen_url | 6: link_drive_original | 7: url_accion
    const active = (cols[0] || "").toUpperCase();
    const endDate = cols[1] || "";
    const badge = cols[2] || "Destacado";
    const title = cols[3] || "";
    const subtitle = cols[4] || "";
    const imageUrl = cols[5] || "";
    const actionUrl = cols[7] || "#directorio";

    if (active !== "SI" || !title) continue;
    if (endDate && /^\d{4}-\d{2}-\d{2}$/.test(endDate) && endDate < todayIso) continue;

    slides.push({
      badge,
      title,
      subtitle,
      imageUrl,
      actionUrl,
    });
  }

  return slides;
}

interface CommunityCarouselProps {
  onNavigateSection: (sectionId: string) => void;
}

export function CommunityCarousel({ onNavigateSection }: CommunityCarouselProps) {
  const [slides, setSlides] = useState<CarouselSlide[]>(FALLBACK_SLIDES);
  const [activeIndex, setActiveIndex] = useState(0);

  useEffect(() => {
    if (!CAROUSEL_SHEET_CSV_URL || CAROUSEL_SHEET_CSV_URL.startsWith("PEGA_AQUI")) return;

    let cancelled = false;
    fetch(CAROUSEL_SHEET_CSV_URL)
      .then((res) => (res.ok ? res.text() : ""))
      .then((csvText) => {
        if (cancelled || !csvText) return;
        const parsed = parseCarouselCsv(csvText);
        if (parsed.length > 0) {
          setSlides(parsed);
          setActiveIndex(0);
        }
      })
      .catch(() => {});

    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (slides.length <= 1) return;
    const interval = window.setInterval(() => {
      setActiveIndex((prev) => (prev + 1) % slides.length);
    }, 6500);
    return () => window.clearInterval(interval);
  }, [slides.length]);

  const current = slides[activeIndex] ?? slides[0];
  if (!current) return null;

  const isInternalAnchor = current.actionUrl.startsWith("#");

  return (
    <section
      aria-label="Cartelera de eventos y promociones"
      className="mx-auto max-w-6xl px-3 pt-4 md:px-6"
    >
      <div className="relative overflow-hidden rounded-3xl border border-border bg-card shadow-sm">
        <div className="relative min-h-[156px] sm:min-h-[176px]">
          {current.imageUrl ? (
            <>
              <img
                src={current.imageUrl}
                alt={current.title}
                className="absolute inset-0 h-full w-full object-cover"
              />
              <div className="absolute inset-0 bg-gradient-to-r from-navy/95 via-navy/85 to-navy/45" />
            </>
          ) : (
            <div className="absolute inset-0 bg-gradient-to-r from-navy via-navy-muted to-primary/85" />
          )}

          <div className="relative z-10 flex min-h-[156px] flex-col justify-between p-5 text-white sm:min-h-[176px] sm:flex-row sm:items-center sm:p-7">
            <div className="max-w-2xl">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-reward/20 px-3 py-1 text-[11px] font-extrabold uppercase tracking-wide text-reward">
                {current.badge.toLowerCase().includes("evento") ||
                current.badge.toLowerCase().includes("aviso") ? (
                  <Calendar className="h-3.5 w-3.5" />
                ) : (
                  <Sparkles className="h-3.5 w-3.5" />
                )}
                {current.badge}
              </span>

              <h2 className="mt-2.5 font-display text-lg font-extrabold leading-snug text-white sm:text-2xl">
                {current.title}
              </h2>

              {current.subtitle ? (
                <p className="mt-1 text-xs leading-relaxed text-white/85 sm:text-sm">
                  {current.subtitle}
                </p>
              ) : null}
            </div>

            <div className="mt-4 flex items-center gap-2 sm:mt-0 sm:shrink-0">
              {isInternalAnchor ? (
                <button
                  type="button"
                  onClick={() => onNavigateSection(current.actionUrl.replace("#", ""))}
                  className="inline-flex h-10 items-center gap-1.5 rounded-full bg-white px-4 text-xs font-extrabold text-navy shadow-sm cursor-pointer transition-transform active:scale-95 hover:bg-white/90"
                >
                  <span>Ver detalles</span>
                </button>
              ) : (
                <a
                  href={current.actionUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex h-10 items-center gap-1.5 rounded-full bg-white px-4 text-xs font-extrabold text-navy shadow-sm transition-transform active:scale-95 hover:bg-white/90"
                >
                  <span>Aprovechar</span>
                  <ExternalLink className="h-3.5 w-3.5" />
                </a>
              )}
            </div>
          </div>
        </div>

        {slides.length > 1 ? (
          <div className="flex items-center justify-between border-t border-border/60 bg-muted/40 px-4 py-2">
            <div className="flex items-center gap-1.5">
              {slides.map((_, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => setActiveIndex(idx)}
                  aria-label={`Ver anuncio ${idx + 1}`}
                  className={`h-2 rounded-full cursor-pointer transition-all ${
                    idx === activeIndex ? "w-6 bg-primary" : "w-2 bg-muted-foreground/35"
                  }`}
                />
              ))}
            </div>

            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() =>
                  setActiveIndex((prev) => (prev - 1 + slides.length) % slides.length)
                }
                aria-label="Anterior"
                className="flex h-7 w-7 items-center justify-center rounded-full border border-border bg-card text-foreground cursor-pointer hover:bg-muted"
              >
                <ChevronLeft className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => setActiveIndex((prev) => (prev + 1) % slides.length)}
                aria-label="Siguiente"
                className="flex h-7 w-7 items-center justify-center rounded-full border border-border bg-card text-foreground cursor-pointer hover:bg-muted"
              >
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>
          </div>
        ) : null}
      </div>
    </section>
  );
}
