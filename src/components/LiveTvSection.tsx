import { useEffect, useMemo, useRef, useState } from "react";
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
  durationSec: number;
}

const DEFAULT_TV_SLOT_SEC = 1800; // 30 min por bloque de programación si no se especifica

function parseCsvLine(line: string): string[] {
  return line
    .split(/,(?=(?:(?:[^"]*"){2})*[^"]*$)/)
    .map((cell) => cell.replace(/^"|"$/g, "").trim());
}

function deterministicShuffle<T>(items: T[], seed: number): T[] {
  const arr = [...items];
  let s = seed || 1;
  const nextRand = () => {
    s = (s * 1664525 + 1013904223) % 4294967296;
    return s / 4294967296;
  };
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(nextRand() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

function toYoutubeEmbed(url: string): string | null {
  const match = url.match(/(?:youtube\.com\/(?:watch\?v=|live\/)|youtu\.be\/)([A-Za-z0-9_-]{6,})/);
  return match ? `https://www.youtube.com/embed/${match[1]}?autoplay=0&rel=0` : null;
}

interface LiveTvSectionProps {
  onTvPlayStart?: () => void;
}

export function LiveTvSection({ onTvPlayStart }: LiveTvSectionProps) {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const [isLive, setIsLive] = useState(false);
  const [liveTitle, setLiveTitle] = useState("TV Mi Publiciudad · En Vivo");
  const [liveUrl, setLiveUrl] = useState("");
  const [programs, setPrograms] = useState<TvProgram[]>([]);
  const [slotTick, setSlotTick] = useState(0);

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
            const customMinutes = Number(cols[8]);
            list.push({
              day: cols[1] || "todos",
              start: cols[2] || "",
              end: cols[3] || "",
              category: cols[4] || "Programa",
              title: cols[5] || "Programación Local",
              subtitle: cols[6] || "",
              videoUrl: cols[7] || "",
              durationSec:
                Number.isFinite(customMinutes) && customMinutes > 0
                  ? customMinutes * 60
                  : DEFAULT_TV_SLOT_SEC,
            });
          }
          setPrograms(list);
        })
        .catch(() => {});
    }
  }, []);

  // Parrilla aleatoria sin repetición sincronizada por día
  const shuffledPrograms = useMemo(() => {
    const playable = programs.filter((p) => Boolean(p.videoUrl));
    if (playable.length === 0) return programs;
    const daySeed = Math.floor(Date.now() / (1000 * 60 * 60 * 24)) + 33;
    return deterministicShuffle(playable, daySeed);
  }, [programs]);

  // Calcular qué programa y en qué segundo exacto va la transmisión continua
  const activeTvSlot = useMemo(() => {
    if (shuffledPrograms.length === 0) return null;
    const totalCycleSec = shuffledPrograms.reduce((acc, p) => acc + p.durationSec, 0);
    const nowSec = Math.floor(Date.now() / 1000);
    let pos = ((nowSec % totalCycleSec) + totalCycleSec) % totalCycleSec;

    for (let i = 0; i < shuffledPrograms.length; i++) {
      const prog = shuffledPrograms[i];
      if (pos < prog.durationSec) {
        return { program: prog, offsetSeconds: pos };
      }
      pos -= prog.durationSec;
    }
    return { program: shuffledPrograms[0], offsetSeconds: 0 };
  }, [shuffledPrograms, slotTick]);

  // Sincronizar el minuto exacto cuando el usuario da Play en TV
  const handleSyncTvPlay = () => {
    if (onTvPlayStart) onTvPlayStart();
    const video = videoRef.current;
    if (!video || isLive || !activeTvSlot) return;

    if (Number.isFinite(video.duration) && video.duration > 10) {
      const targetTime = activeTvSlot.offsetSeconds % Math.max(1, Math.floor(video.duration - 2));
      if (Math.abs(video.currentTime - targetTime) > 5) {
        try {
          video.currentTime = targetTime;
        } catch {
          // Ignorar si aún está cargando
        }
      }
    }
  };

  const currentProgram = activeTvSlot?.program || programs[0];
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

        <span className="inline-flex items-center gap-1.5 rounded-full bg-red-600 px-3 py-1 text-xs font-extrabold text-white animate-pulse">
          <Radio className="h-3.5 w-3.5" /> EN VIVO AHORA
        </span>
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
                ref={videoRef}
                src={liveUrl}
                controls
                playsInline
                onPlay={onTvPlayStart}
                className="h-full w-full object-contain"
              />
            )
          ) : currentProgram?.videoUrl ? (
            <video
              ref={videoRef}
              src={currentProgram.videoUrl}
              controls
              playsInline
              onLoadedMetadata={handleSyncTvPlay}
              onPlay={handleSyncTvPlay}
              onEnded={() => {
                setSlotTick((t) => t + 1);
                setTimeout(() => {
                  videoRef.current?.play().catch(() => {});
                }, 200);
              }}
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
              {isLive
                ? "Transmisión Especial en Directo"
                : `${currentProgram?.category || "Canal Local"} · Señal Continua Sincronizada`}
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
