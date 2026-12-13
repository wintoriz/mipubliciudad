import React, { useEffect, useRef, useState } from "react";
import {
  CloudSun,
  Compass,
  Gamepad2,
  Home,
  Pause,
  Play,
  Radio,
  Repeat,
  Search,
  Shuffle,
  SkipForward,
  Tv,
} from "lucide-react";
import {
  RADIO_CONTROL_CSV_URL,
  RADIO_PLAYLIST,
  RADIO_SCHEDULE_CSV_URL,
  RADIO_SHEET_CSV_URL,
  RADIO_SPOTS_CSV_URL,
} from "@/config";

interface TrackItem {
  title: string;
  artist: string;
  channel: string;
  src: string;
  isSpot?: boolean;
}

interface ScheduleSlot {
  start: string;
  end: string;
  channel: string;
  label: string;
}

function parseCsvLine(line: string): string[] {
  return line
    .split(/,(?=(?:(?:[^"]*"){2})*[^"]*$)/)
    .map((cell) => cell.replace(/^"|"$/g, "").trim());
}

function getCurrentTimeHHMM(): string {
  const now = new Date();
  const hh = String(now.getHours()).padStart(2, "0");
  const mm = String(now.getMinutes()).padStart(2, "0");
  return `${hh}:${mm}`;
}

interface AppChromeProps {
  children: React.ReactNode;
  searchQuery: string;
  onSearchChange: (value: string) => void;
  onNavigateSection: (sectionId: string) => void;
  externalPauseSignal?: number;
}

export function AppChrome({
  children,
  searchQuery,
  onSearchChange,
  onNavigateSection,
  externalPauseSignal = 0,
}: AppChromeProps) {
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const preloadRef = useRef<HTMLAudioElement | null>(null);

  const [tracks, setTracks] = useState<TrackItem[]>(
    RADIO_PLAYLIST.map((t) => ({
      title: t.title,
      artist: t.artist || "Radio Mi Publiciudad",
      channel: "general",
      src: t.src,
    }))
  );
  const [spots, setSpots] = useState<TrackItem[]>([]);
  const [activeChannel, setActiveChannel] = useState<string>("todos");
  const [scheduleSlots, setScheduleSlots] = useState<ScheduleSlot[]>([]);

  // Interruptor Radio en Vivo desde Control
  const [radioLiveActive, setRadioLiveActive] = useState(false);
  const [radioLiveTitle, setRadioLiveTitle] = useState("Programa en Vivo · Mi Publiciudad");
  const [radioLiveUrl, setRadioLiveUrl] = useState("");

  // Controles de reproducción
  const [isPlaying, setIsPlaying] = useState(false);
  const [isShuffle, setIsShuffle] = useState(true);
  const [currentTrack, setCurrentTrack] = useState<TrackItem | null>(null);
  const [playedIndices, setPlayedIndices] = useState<number[]>([]);
  const [songsSinceSpot, setSongsSinceSpot] = useState(0);

  // Clima Cholula
  const [weatherTemp, setWeatherTemp] = useState<string>("22°C · Cholula");

  // Cargar Clima de San Pedro Cholula (Open-Meteo sin API key)
  useEffect(() => {
    fetch(
      "https://api.open-meteo.com/v1/forecast?latitude=19.06&longitude=-98.30&current_weather=true"
    )
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (data?.current_weather?.temperature !== undefined) {
          setWeatherTemp(`${Math.round(data.current_weather.temperature)}°C · San Pedro Cholula`);
        }
      })
      .catch(() => {});
  }, []);

  // Cargar Control, Canciones, Spots y Programación desde Google Sheets
  useEffect(() => {
    if (RADIO_CONTROL_CSV_URL) {
      fetch(RADIO_CONTROL_CSV_URL)
        .then((r) => (r.ok ? r.text() : ""))
        .then((csv) => {
          if (!csv) return;
          const lines = csv.split(/\r?\n/).filter(Boolean);
          for (let i = 1; i < lines.length; i++) {
            const [param, val] = parseCsvLine(lines[i]);
            if (param === "channel_activo" && val) setActiveChannel(val.toLowerCase());
            if (param === "radio_en_vivo_activo") {
              setRadioLiveActive((val || "").toUpperCase() === "SI");
            }
            if (param === "radio_en_vivo_titulo" && val) setRadioLiveTitle(val);
            if (param === "radio_en_vivo_url" && val) setRadioLiveUrl(val);
          }
        })
        .catch(() => {});
    }

    if (RADIO_SHEET_CSV_URL) {
      fetch(RADIO_SHEET_CSV_URL)
        .then((r) => (r.ok ? r.text() : ""))
        .then((csv) => {
          if (!csv) return;
          const lines = csv.split(/\r?\n/).filter(Boolean);
          const loaded: TrackItem[] = [];
          for (let i = 1; i < lines.length; i++) {
            const cols = parseCsvLine(lines[i]);
            // 0:id | 1:titulo | 2:artista | 3:canal | 4:url
            const title = cols[1] || "";
            const artist = cols[2] || "Radio Mi Publiciudad";
            const channel = (cols[3] || "general").toLowerCase();
            const src = cols[4] || "";
            if (src.startsWith("https://")) {
              loaded.push({ title: title || "Música Local", artist, channel, src });
            }
          }
          if (loaded.length > 0) setTracks(loaded);
        })
        .catch(() => {});
    }

    if (RADIO_SPOTS_CSV_URL) {
      fetch(RADIO_SPOTS_CSV_URL)
        .then((r) => (r.ok ? r.text() : ""))
        .then((csv) => {
          if (!csv) return;
          const lines = csv.split(/\r?\n/).filter(Boolean);
          const loadedSpots: TrackItem[] = [];
          for (let i = 1; i < lines.length; i++) {
            const cols = parseCsvLine(lines[i]);
            const active = (cols[0] || "SI").toUpperCase();
            const title = cols[1] || "Anuncio Aliado";
            const src = cols[2] || cols[3] || "";
            if (active === "SI" && src.startsWith("https://")) {
              loadedSpots.push({
                title,
                artist: "Comunidad Mi Publiciudad",
                channel: "spot",
                src,
                isSpot: true,
              });
            }
          }
          setSpots(loadedSpots);
        })
        .catch(() => {});
    }

    if (RADIO_SCHEDULE_CSV_URL) {
      fetch(RADIO_SCHEDULE_CSV_URL)
        .then((r) => (r.ok ? r.text() : ""))
        .then((csv) => {
          if (!csv) return;
          const lines = csv.split(/\r?\n/).filter(Boolean);
          const slots: ScheduleSlot[] = [];
          for (let i = 1; i < lines.length; i++) {
            const cols = parseCsvLine(lines[i]);
            if (cols[0] && cols[1] && cols[2]) {
              slots.push({
                start: cols[0],
                end: cols[1],
                channel: cols[2].toLowerCase(),
                label: cols[3] || cols[2],
              });
            }
          }
          setScheduleSlots(slots);
        })
        .catch(() => {});
    }
  }, []);

  // Pausar radio si inicia video en TV en Vivo
  useEffect(() => {
    if (externalPauseSignal > 0 && audioRef.current && !audioRef.current.paused) {
      audioRef.current.pause();
      setIsPlaying(false);
    }
  }, [externalPauseSignal]);

  // Filtrar lista según canal activo (Control o Programación por hora)
  const effectiveChannel = (() => {
    if (activeChannel !== "todos" && activeChannel !== "auto") return activeChannel;
    const nowHHMM = getCurrentTimeHHMM();
    const match = scheduleSlots.find((s) => nowHHMM >= s.start && nowHHMM <= s.end);
    return match ? match.channel : activeChannel;
  })();

  const filteredTracks = tracks.filter((t) => {
    if (effectiveChannel === "todos" || effectiveChannel === "auto") return true;
    if (effectiveChannel === "navidad") return t.channel === "navidad";
    return t.channel !== "navidad";
  });

  const activeList = filteredTracks.length > 0 ? filteredTracks : tracks;

  const pickNextTrack = (): TrackItem | null => {
    if (radioLiveActive && radioLiveUrl.startsWith("https://")) {
      return {
        title: radioLiveTitle,
        artist: "🔴 EN VIVO AHORA",
        channel: "vivo",
        src: radioLiveUrl,
      };
    }

    // Insertar spot cada 3 canciones si hay spots disponibles
    if (spots.length > 0 && songsSinceSpot >= 3 && !currentTrack?.isSpot) {
      setSongsSinceSpot(0);
      return spots[Math.floor(Math.random() * spots.length)];
    }

    if (activeList.length === 0) return null;

    let nextIdx = 0;
    if (isShuffle) {
      const remaining = activeList
        .map((_, idx) => idx)
        .filter((idx) => !playedIndices.includes(idx));
      const pool = remaining.length > 0 ? remaining : activeList.map((_, idx) => idx);
      nextIdx = pool[Math.floor(Math.random() * pool.length)];
      setPlayedIndices(remaining.length > 0 ? [...playedIndices, nextIdx] : [nextIdx]);
    } else {
      const currentIdx = currentTrack
        ? activeList.findIndex((t) => t.src === currentTrack.src)
        : -1;
      nextIdx = (currentIdx + 1) % activeList.length;
    }

    setSongsSinceSpot((prev) => prev + 1);
    return activeList[nextIdx] || activeList[0];
  };

  const playTrack = (track: TrackItem) => {
    const audio = audioRef.current;
    if (!audio) return;
    setCurrentTrack(track);
    audio.src = track.src;
    audio
      .play()
      .then(() => {
        setIsPlaying(true);
        if ("mediaSession" in navigator) {
          navigator.mediaSession.metadata = new MediaMetadata({
            title: track.title,
            artist: track.artist,
            album: "Radio Mi Publiciudad · Cholula",
          });
        }
      })
      .catch(() => {
        setIsPlaying(false);
      });
  };

  const handleTogglePlay = () => {
    const audio = audioRef.current;
    if (!audio) return;

    if (isPlaying) {
      audio.pause();
      setIsPlaying(false);
      return;
    }

    if (radioLiveActive && radioLiveUrl.startsWith("https://")) {
      playTrack({
        title: radioLiveTitle,
        artist: "🔴 EN VIVO AHORA",
        channel: "vivo",
        src: radioLiveUrl,
      });
      return;
    }

    if (currentTrack && audio.src) {
      audio
        .play()
        .then(() => setIsPlaying(true))
        .catch(() => {
          const next = pickNextTrack();
          if (next) playTrack(next);
        });
    } else {
      const first = pickNextTrack();
      if (first) playTrack(first);
    }
  };

  const handleNext = () => {
    const next = pickNextTrack();
    if (next) playTrack(next);
  };

  // Inicializar primer título visible sin auto-play forzado
  useEffect(() => {
    if (!currentTrack && activeList.length > 0) {
      setCurrentTrack(
        radioLiveActive && radioLiveUrl
          ? { title: radioLiveTitle, artist: "🔴 EN VIVO AHORA", channel: "vivo", src: radioLiveUrl }
          : activeList[0]
      );
    }
  }, [activeList.length, radioLiveActive, radioLiveTitle, radioLiveUrl]);

  const sectionLabel = radioLiveActive
    ? "🔴 Transmisión en Vivo"
    : currentTrack?.isSpot
    ? "Espacio Aliado"
    : `Sección: ${effectiveChannel.toUpperCase()} · ${
        isShuffle ? "Aleatorio" : "Continuo"
      }`;

  return (
    <div className="min-h-screen bg-background pb-48 text-foreground">
      {/* Motor de audio único permanente */}
      <audio
        ref={audioRef}
        preload="auto"
        onEnded={handleNext}
        onError={() => {
          if (!radioLiveActive) handleNext();
        }}
      />
      <audio ref={preloadRef} preload="metadata" className="hidden" />

      {/* ENCABEZADO SUPERIOR FIJO (Logo + Clima sobre fondo difuminado + Botón Únete amarillo) */}
      <header className="sticky top-0 z-40 border-b border-white/10 bg-slate-950/85 text-white backdrop-blur-md">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-3 py-2.5 md:px-6">
          <div>
            <button
              type="button"
              onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}
              className="font-display text-xl font-extrabold tracking-tight text-white cursor-pointer sm:text-2xl"
            >
              Mi Publiciudad
            </button>
            <div className="flex items-center gap-1.5 text-xs font-semibold text-amber-300">
              <CloudSun className="h-3.5 w-3.5" />
              <span>{weatherTemp}</span>
            </div>
          </div>

          <button
            type="button"
            onClick={() => onNavigateSection("unete-section")}
            className="rounded-xl bg-amber-400 px-5 py-2.5 font-display text-sm font-extrabold text-slate-950 shadow-md transition-transform active:scale-95 hover:bg-amber-300 cursor-pointer"
          >
            Únete
          </button>
        </div>
      </header>

      {/* CONTENIDO PRINCIPAL */}
      <main>{children}</main>

      {/* DOCK INFERIOR FIJO: Búsqueda + Radio Grande + Iconos del Menú */}
      <div className="fixed inset-x-0 bottom-0 z-40 shadow-2xl">
        {/* Barra de búsqueda fija */}
        <div className="border-t border-border bg-card/95 px-3 py-2 backdrop-blur-md">
          <div className="mx-auto flex max-w-6xl items-center gap-2 rounded-full border border-border bg-background px-3.5 py-1.5">
            <Search className="h-4 w-4 shrink-0 text-muted-foreground" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => onSearchChange(e.target.value)}
              placeholder="Buscar comercios, promociones, café, clases..."
              className="w-full bg-transparent text-xs font-medium text-foreground placeholder:text-muted-foreground focus:outline-none sm:text-sm"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => onSearchChange("")}
                className="text-xs font-bold text-primary cursor-pointer"
              >
                Limpiar
              </button>
            )}
          </div>
        </div>

        {/* Barra de Radio Grande (estilo boceto rojo/oscuro con Play grande, Siguiente y Aleatorio/Continuo) */}
        <div
          className={`${
            radioLiveActive ? "bg-red-700" : "bg-red-600"
          } px-3 py-2.5 text-white transition-colors`}
        >
          <div className="mx-auto flex max-w-6xl items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              {/* Botón Play/Pause Grande */}
              <button
                type="button"
                onClick={handleTogglePlay}
                aria-label={isPlaying ? "Pausar radio" : "Reproducir radio"}
                className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full border-2 border-slate-950 bg-white text-slate-950 shadow-md transition-transform active:scale-95 cursor-pointer"
              >
                {isPlaying ? (
                  <Pause className="h-6 w-6 fill-current" />
                ) : (
                  <Play className="ml-0.5 h-6 w-6 fill-current" />
                )}
              </button>

              {/* Botón Siguiente */}
              <button
                type="button"
                onClick={handleNext}
                aria-label="Siguiente pista"
                className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-black/25 text-white hover:bg-black/40 cursor-pointer"
              >
                <SkipForward className="h-5 w-5 fill-current" />
              </button>
            </div>

            {/* Nombre de la canción y Sección */}
            <div className="min-w-0 flex-1">
              <p className="truncate font-display text-sm font-extrabold text-white sm:text-base">
                {radioLiveActive
                  ? radioLiveTitle
                  : currentTrack?.title || "Radio Mi Publiciudad"}
              </p>
              <p className="truncate text-[11px] font-semibold text-white/90">
                {sectionLabel}
              </p>
            </div>

            {/* Interruptor Aleatorio vs Continuo */}
            {!radioLiveActive && (
              <button
                type="button"
                onClick={() => setIsShuffle((prev) => !prev)}
                title={
                  isShuffle
                    ? "Modo Aleatorio activo (toca para cambiar a Continuo)"
                    : "Modo Continuo en orden (toca para cambiar a Aleatorio)"
                }
                className="flex shrink-0 items-center gap-1 rounded-full bg-black/30 px-3 py-1.5 text-[11px] font-extrabold text-white hover:bg-black/45 cursor-pointer"
              >
                {isShuffle ? (
                  <>
                    <Shuffle className="h-3.5 w-3.5" />
                    <span className="hidden sm:inline">Aleatorio</span>
                  </>
                ) : (
                  <>
                    <Repeat className="h-3.5 w-3.5" />
                    <span className="hidden sm:inline">Continuo</span>
                  </>
                )}
              </button>
            )}
          </div>
        </div>

        {/* Iconos del menú fijo inferior */}
        <nav
          aria-label="Navegación principal"
          className="border-t border-border bg-card px-2 py-1.5 text-foreground"
        >
          <div className="mx-auto grid max-w-6xl grid-cols-4 text-center">
            <button
              type="button"
              onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}
              className="flex flex-col items-center justify-center gap-0.5 py-1 text-[11px] font-bold hover:text-primary cursor-pointer"
            >
              <Home className="h-4 w-4" />
              <span>Inicio</span>
            </button>
            <button
              type="button"
              onClick={() => onNavigateSection("juega-y-gana")}
              className="flex flex-col items-center justify-center gap-0.5 py-1 text-[11px] font-bold hover:text-primary cursor-pointer"
            >
              <Gamepad2 className="h-4 w-4" />
              <span>Juega</span>
            </button>
            <button
              type="button"
              onClick={() => onNavigateSection("comercios-aliados")}
              className="flex flex-col items-center justify-center gap-0.5 py-1 text-[11px] font-bold hover:text-primary cursor-pointer"
            >
              <Compass className="h-4 w-4" />
              <span>Comunidad</span>
            </button>
            <button
              type="button"
              onClick={() => onNavigateSection("tv-en-vivo")}
              className="flex flex-col items-center justify-center gap-0.5 py-1 text-[11px] font-bold hover:text-primary cursor-pointer"
            >
              <Tv className="h-4 w-4" />
              <span>TV en Vivo</span>
            </button>
          </div>
        </nav>
      </div>
    </div>
  );
}
