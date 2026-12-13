import { useEffect, useState } from "react";
import { Radio, Tv } from "lucide-react";
import { RADIO_CONTROL_CSV_URL, TV_PROGRAMMING_CSV_URL } from "@/config";

interface TvProgram {
  day: string;
  start: string;
  end: string;
  category: string;
  title: string;
  subtitle: string;
  videoUrl: string;
}

function parseCsvLine(line: string): string[] {
  return line
    .split(/,(?=(?:(?:[^"]*"){2})*[^"]*$)/)
    .map((cell) => cell.replace(/^"|"$/g, "").trim());
}

function toYoutubeEmbed(url: string): string | null {
  const match = url.match(/(?:youtube\.com\/(?:watch\?v=|live\/)|youtu\.be\/)([A-Za-z0-9_-]{6,})/);
  return match ? `https://www.youtube.com/embed/${match[1]}?autoplay=0&rel=0` : null;
}

interface LiveTvSectionProps {
  onTvPlayStart?: () => void;
}

export function LiveTvSection({ onTvPlayStart }: LiveTvSectionProps) {
  const [isLive, setIsLive] = useState(false);
  const [liveTitle, setLiveTitle] = useState("TV Mi Publiciudad · En Vivo");
  const [liveUrl, setLiveUrl] = useState("");
  const [programs, setPrograms] = useState<TvProgram[]>([]);

  useEffect(() => {
    if (RADIO_CONTROL_CSV_URL) {
      fetch(RADIO_CONTROL_CSV_URL)
        .then((r) => (r.ok ? r.text() : ""))
        .then((csv) => {
          if (!csv) return;
          const lines = csv.split(/\r?\n/).filter(Boolean);
          for (let i = 1; i < lines.length; i++) {
            const [param, val] = parseCsvLine(lines[i]);
            if (param === "tv_en_vivo_activo") setIsLive((val || "").toUpperCase() === "SI");
            if (param === "tv_en_vivo_titulo" && val) setLiveTitle(val);
            if (param === "tv_en_vivo_url" && val) setLiveUrl(val);
          }
        })
        .catch(() => {});
    }

    if (TV_PROGRAMMING_CSV_URL) {
      fetch(TV_PROGRAMMING_CSV_URL)
        .then((r) => (r.ok ? r.text() : ""))
        .then((csv) => {
          if (!csv) return;
          const lines = csv.split(/\r?\n/).filter(Boolean);
          const list: TvProgram[] = [];
          for (let i = 1; i < lines.length; i++) {
            const cols = parseCsvLine(lines[i]);
            if ((cols[0] || "").toUpperCase() !== "SI") continue;
            list.push({
              day: cols[1] || "todos",
              start: cols[2] || "",
              end: cols[3] || "",
              category: cols[4] || "Programa",
              title: cols[5] || "Programación Local",
              subtitle: cols[6] || "",
              videoUrl: cols[7] || "",
            });
          }
          setPrograms(list);
        })
        .catch(() => {});
    }
  }, []);

  const currentProgram = programs.find((p) => Boolean(p.videoUrl)) || programs[0];
  const ytEmbed = isLive && liveUrl ? toYoutubeEmbed(liveUrl) : null;

  return (
    <section id="tv-en-vivo" className="mx-auto max-w-6xl px-3 py-8 md:px-6">
      <div className="mb-4 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Tv className="h-6 w-6 text-primary" />
          <h2 className="font-display text-xl font-extrabold text-foreground sm:text-2xl">
            TV Mi Publiciudad
          </h2>
        </div>

        {isLive ? (
          <span className="inline-flex items-center gap-1.5 rounded-full bg-red-600 px-3 py-1 text-xs font-extrabold text-white animate-pulse">
            <Radio className="h-3.5 w-3.5" /> EN VIVO AHORA
          </span>
        ) : (
          <span className="rounded-full bg-muted px-3 py-1 text-xs font-bold text-muted-foreground">
            Programación Continua
          </span>
        )}
      </div>

      <div className="overflow-hidden rounded-3xl border border-border bg-slate-950 text-white shadow-lg">
        <div className="aspect-video w-full bg-black">
          {isLive && liveUrl ? (
            ytEmbed ? (
              <iframe
                src={ytEmbed}
                title={liveTitle}
                className="h-full w-full border-0"
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                allowFullScreen
              />
            ) : (
              <video
                src={liveUrl}
                controls
                playsInline
                onPlay={onTvPlayStart}
                className="h-full w-full object-contain"
              />
            )
          ) : currentProgram?.videoUrl ? (
            <video
              src={currentProgram.videoUrl}
              controls
              playsInline
              onPlay={onTvPlayStart}
              className="h-full w-full object-contain"
            />
          ) : (
            <div className="flex h-full flex-col items-center justify-center p-6 text-center">
              <Tv className="h-12 w-12 text-white/40" />
              <p className="mt-3 font-display text-base font-bold">
                {isLive ? liveTitle : currentProgram?.title || "Próximamente Programación en Video"}
              </p>
              <p className="mt-1 max-w-md text-xs text-white/70">
                Pega tus enlaces directos .mp4 de Archive.org en la pestaña TV_Programacion o activa el interruptor tv_en_vivo_activo en Control.
              </p>
            </div>
          )}
        </div>

        <div className="flex flex-col justify-between gap-2 p-4 sm:flex-row sm:items-center">
          <div>
            <span className="text-[11px] font-bold uppercase tracking-wider text-amber-400">
              {isLive ? "Transmisión Especial en Directo" : currentProgram?.category || "Canal Local"}
            </span>
            <h3 className="font-display text-base font-extrabold sm:text-lg">
              {isLive ? liveTitle : currentProgram?.title || "Cultura, Series y Podcasts de Cholula"}
            </h3>
            {!isLive && currentProgram?.subtitle && (
              <p className="text-xs text-white/75">{currentProgram.subtitle}</p>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
