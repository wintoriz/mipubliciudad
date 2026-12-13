import { useEffect, useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { CAROUSEL_SHEET_CSV_URL } from "@/config";

export interface CarouselSlide {
  badge: string;
  title: string;
  subtitle: string;
  imageUrl: string;
  targetType: "micrositio" | "externo";
  targetValue: string;
  actionUrl: string;
}

const FALLBACK_SLIDES: CarouselSlide[] = [
  {
    badge: "Patrocinador Fundador",
    title: "Isabel Town Café",
    subtitle: "",
    imageUrl: "https://lh3.googleusercontent.com/d/1XfZk4B9BeKhuGC6qsAw55BLYDpCabSCe",
    targetType: "micrositio",
    targetValue: "isabel-town",
    actionUrl: "https://wa.me/522223881886",
  },
];

function parseCsvLine(line: string): string[] {
  return line
    .split(/,(?=(?:(?:[^"]*"){2})*[^"]*$)/)
    .map((cell) => cell.replace(/^"|"$/g, "").trim());
}

function parseCarouselCsv(csvText: string): CarouselSlide[] {
  const lines = csvText.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
  if (lines.length <= 1) return [];

  const todayIso = new Date().toISOString().slice(0, 10);
  const slides: CarouselSlide[] = [];

  for (let i = 1; i < lines.length; i++) {
    const cols = parseCsvLine(lines[i]);
    // 0:activo | 1:fecha_fin | 2:etiqueta | 3:titulo | 4:subtitulo | 5:imagen_url | 6:link_drive | 7:tipo_destino | 8:destino | 9:url_accion
    const active = (cols[0] || "").toUpperCase();
    const endDate = cols[1] || "";
    const badge = cols[2] || "Destacado";
    const title = cols[3] || "";
    const subtitle = cols[4] || "";
    const imageUrl = cols[5] || "";
    const targetType = (cols[7] || "").toLowerCase() === "micrositio" ? "micrositio" : "externo";
    const targetValue = cols[8] || "";
    const actionUrl = cols[9] || "";

    if (active !== "SI" || !imageUrl) continue;
    if (endDate && /^\d{4}-\d{2}-\d{2}$/.test(endDate) && endDate < todayIso) continue;

    slides.push({ badge, title, subtitle, imageUrl, targetType, targetValue, actionUrl });
  }
  return slides;
}

interface CommunityCarouselProps {
  onOpenMicrosite: (slug: string) => void;
}

export function CommunityCarousel({ onOpenMicrosite }: CommunityCarouselProps) {
  const [slides, setSlides] = useState<CarouselSlide[]>(FALLBACK_SLIDES);
  const [activeIndex, setActiveIndex] = useState(0);

  useEffect(() => {
    if (!CAROUSEL_SHEET_CSV_URL) return;
    let cancelled = false;
    fetch(CAROUSEL_SHEET_CSV_URL)
      .then((res) => (res.ok ? res.text() : ""))
      .then((csv) => {
        if (cancelled || !csv) return;
        const parsed = parseCarouselCsv(csv);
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
    const timer = window.setInterval(() => {
      setActiveIndex((prev) => (prev + 1) % slides.length);
    }, 6000);
    return () => window.clearInterval(timer);
  }, [slides.length]);

  const current = slides[activeIndex] ?? slides[0];
  if (!current) return null;

  const handleBannerClick = () => {
    if (current.targetType === "micrositio" && current.targetValue) {
      onOpenMicrosite(current.targetValue);
    } else if (current.actionUrl) {
      window.open(current.actionUrl, "_blank", "noopener,noreferrer");
    }
  };

  return (
    <section aria-label="Banners principales" className="mx-auto max-w-6xl px-3 pt-3 md:px-6">
      <div className="relative overflow-hidden rounded-3xl border border-border bg-slate-900 shadow-md">
        <button
          type="button"
          onClick={handleBannerClick}
          className="group relative block aspect-[11/6] w-full cursor-pointer overflow-hidden text-left focus:outline-none"
        >
          <img
            src={current.imageUrl}
            alt={current.title}
            className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.02]"
          />

          {/* Etiqueta discreta inferior derecha sin tapar el arte */}
          <div className="absolute bottom-2.5 right-3 z-10 rounded-full bg-black/70 px-3 py-1 text-[11px] font-bold text-white backdrop-blur-sm">
            {current.title}
          </div>
        </button>

        {slides.length > 1 && (
          <>
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                setActiveIndex((prev) => (prev - 1 + slides.length) % slides.length);
              }}
              aria-label="Banner anterior"
              className="absolute left-2.5 top-1/2 z-20 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-full bg-black/55 text-white backdrop-blur-sm hover:bg-black/80 cursor-pointer"
            >
              <ChevronLeft className="h-5 w-5" />
            </button>
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                setActiveIndex((prev) => (prev + 1) % slides.length);
              }}
              aria-label="Banner siguiente"
              className="absolute right-2.5 top-1/2 z-20 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-full bg-black/55 text-white backdrop-blur-sm hover:bg-black/80 cursor-pointer"
            >
              <ChevronRight className="h-5 w-5" />
            </button>

            <div className="absolute bottom-2.5 left-1/2 z-20 flex -translate-x-1/2 items-center gap-1.5 rounded-full bg-black/45 px-2.5 py-1 backdrop-blur-sm">
              {slides.map((_, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => setActiveIndex(idx)}
                  aria-label={`Ir a banner ${idx + 1}`}
                  className={`h-2 rounded-full transition-all cursor-pointer ${
                    idx === activeIndex ? "w-5 bg-white" : "w-2 bg-white/50"
                  }`}
                />
              ))}
            </div>
          </>
        )}
      </div>
    </section>
  );
}
