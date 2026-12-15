import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  CloudSun,
  Compass,
  Gamepad2,
  Home,
  Lock,
  Pause,
  Play,
  Radio,
  Search,
  SkipForward,
  Tv,
  Volume2,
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

const DEFAULT_SONG_DURATION_SEC = 210; // 3:30 min estándar por bloque musical
const DEFAULT_SPOT_DURATION_SEC = 25; // 25 seg estándar por anuncio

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

/**
 * Baraja determinista sin repetición basada en semilla diaria (para que todos escuchen el mismo orden aleatorio sin repetir hasta agotar la lista)
 */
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

interface LiveSlotResult {
  track: TrackItem;
  offsetSeconds: number;
  remainingSeconds: number;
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
  const userWantsPlayRef = useRef<boolean>(false);
  const wakeLockRef = useRef<any>(null);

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

  // Controles y estado en vivo
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTrack, setCurrentTrack] = useState<TrackItem | null>(null);
  const [spotCountdown, setSpotCountdown] = useState<number>(0);

  // Clima Cholula
  const [weatherTemp, setWeatherTemp] = useState<string>("22°C · Cholula");

  // Clima de San Pedro Cholula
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
            // Ignora la fila solo si tú escribiste explícitamente "NO" en alguna celda
            if (cols.some((c) => c.toUpperCase() === "NO")) continue;
            // Busca automáticamente la URL https:// en cualquier columna de la fila
            const src = cols.find((c) => c.startsWith("https://")) || "";
            const title =
              cols.find((c) => c && !c.startsWith("https://") && c.toUpperCase() !== "SI") ||
              "Anuncio Aliado";
            if (src) {
              loadedSpots.push({
                title,
                artist: "Patrocinador Mi Publiciudad",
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
      userWantsPlayRef.current = false;
      audioRef.current.pause();
      setIsPlaying(false);
    }
  }, [externalPauseSignal]);

  // Canal activo por Control u horario
  const effectiveChannel = (() => {
    if (activeChannel !== "todos" && activeChannel !== "auto") return activeChannel;
    const nowHHMM = getCurrentTimeHHMM();
    const match = scheduleSlots.find((s) => nowHHMM >= s.start && nowHHMM <= s.end);
    return match ? match.channel : activeChannel;
  })();

  const filteredTracks = useMemo(() => {
    const base = tracks.filter((t) => {
      if (effectiveChannel === "todos" || effectiveChannel === "auto") return true;
      if (effectiveChannel === "navidad") return t.channel === "navidad";
      return t.channel !== "navidad";
    });
    return base.length > 0 ? base : tracks;
  }, [tracks, effectiveChannel]);

  /**
   * Construye la programación continua sincronizada:
   * - Orden aleatorio sin repetición hasta agotar todas las canciones
   * - Inserta 1 Spot obligatorio cada 2 canciones
   */
  const masterTimeline = useMemo(() => {
    if (filteredTracks.length === 0) return [];
    const daySeed = Math.floor(Date.now() / (1000 * 60 * 60 * 24));
    const shuffledSongs = deterministicShuffle(filteredTracks, daySeed);
    const shuffledSpots =
      spots.length > 0 ? deterministicShuffle(spots, daySeed + 77) : [];

    const sequence: { track: TrackItem; durationSec: number }[] = [];
    let spotCursor = 0;

    shuffledSongs.forEach((song, idx) => {
      sequence.push({ track: song, durationSec: DEFAULT_SONG_DURATION_SEC });
      // Cada 2 canciones insertamos un spot
      if ((idx + 1) % 2 === 0 && shuffledSpots.length > 0) {
        sequence.push({
          track: shuffledSpots[spotCursor % shuffledSpots.length],
          durationSec: DEFAULT_SPOT_DURATION_SEC,
        });
        spotCursor += 1;
      }
    });

    return sequence;
  }, [filteredTracks, spots]);

  /**
   * Calcula qué pista y en qué segundo exacto está sonando en este instante global
   */
  const getLiveSyncedSlot = (extraAdvanceSec = 0): LiveSlotResult | null => {
    if (radioLiveActive && radioLiveUrl.startsWith("https://")) {
      return {
        track: {
          title: radioLiveTitle,
          artist: "🔴 EN VIVO AHORA",
          channel: "vivo",
          src: radioLiveUrl,
        },
        offsetSeconds: 0,
        remainingSeconds: 3600,
      };
    }

    if (masterTimeline.length === 0) return null;

    const totalCycleSec = masterTimeline.reduce((acc, item) => acc + item.durationSec, 0);
    const nowSec = Math.floor(Date.now() / 1000) + extraAdvanceSec;
    let posInCycle = ((nowSec % totalCycleSec) + totalCycleSec) % totalCycleSec;

    for (let i = 0; i < masterTimeline.length; i++) {
      const slot = masterTimeline[i];
      if (posInCycle < slot.durationSec) {
        return {
          track: slot.track,
          offsetSeconds: posInCycle,
          remainingSeconds: slot.durationSec - posInCycle,
        };
      }
      posInCycle -= slot.durationSec;
    }

    return {
      track: masterTimeline[0].track,
      offsetSeconds: 0,
      remainingSeconds: masterTimeline[0].durationSec,
    };
  };

  // Mantener Wake Lock activo cuando el usuario reproduce radio para evitar suspensión en móvil
  const requestWakeLock = async () => {
    try {
      if ("wakeLock" in navigator && !wakeLockRef.current) {
        wakeLockRef.current = await (navigator as any).wakeLock.request("screen");
        wakeLockRef.current?.addEventListener("release", () => {
          wakeLockRef.current = null;
        });
      }
    } catch {
      // Ignorar si el dispositivo no lo soporta
    }
  };

  const syncMediaSession = (track: TrackItem) => {
    if (!("mediaSession" in navigator)) return;
    navigator.mediaSession.metadata = new MediaMetadata({
      title: track.title,
      artist: track.artist,
      album: track.isSpot
        ? "Anuncio Aliado · Mi Publiciudad"
        : "Radio en Vivo · Mi Publiciudad",
    });

    navigator.mediaSession.setActionHandler("play", () => {
      userWantsPlayRef.current = true;
      tuneToLiveStream();
    });
    navigator.mediaSession.setActionHandler("pause", () => {
      userWantsPlayRef.current = false;
      audioRef.current?.pause();
      setIsPlaying(false);
    });

    // Bloquear salto desde audífonos o pantalla bloqueada durante los spots
    if (track.isSpot) {
      navigator.mediaSession.setActionHandler("nexttrack", null);
      navigator.mediaSession.setActionHandler("seekforward", null);
    } else {
      navigator.mediaSession.setActionHandler("nexttrack", () => {
        handleManualSkip();
      });
    }
  };

  /**
   * Sintoniza el flujo en vivo en el punto exacto del reloj global
   */
  const tuneToLiveStream = (advanceSeconds = 0) => {
    const audio = audioRef.current;
    const slot = getLiveSyncedSlot(advanceSeconds);
    if (!audio || !slot) return;

    setCurrentTrack(slot.track);
    if (slot.track.isSpot) {
      setSpotCountdown(Math.max(1, Math.round(slot.remainingSeconds)));
    } else {
      setSpotCountdown(0);
    }

    // Precargar la siguiente pista para transición sin cortes en segundo plano
    const nextSlot = getLiveSyncedSlot(advanceSeconds + slot.remainingSeconds + 2);
    if (preloadRef.current && nextSlot && nextSlot.track.src !== slot.track.src) {
      preloadRef.current.src = nextSlot.track.src;
    }

    const needsNewSrc = audio.src !== slot.track.src;
    if (needsNewSrc) {
      audio.src = slot.track.src;
    }

    const applySeekAndPlay = () => {
      if (!radioLiveActive && slot.offsetSeconds > 2 && Number.isFinite(audio.duration) && audio.duration > 10) {
        const safeOffset = slot.offsetSeconds % Math.max(1, Math.floor(audio.duration - 2));
        if (Math.abs(audio.currentTime - safeOffset) > 3) {
          try {
            audio.currentTime = safeOffset;
          } catch {
            // Si aún no termina de cargar metadatos, se ajusta en onLoadedMetadata
          }
        }
      }

      audio
        .play()
        .then(() => {
          setIsPlaying(true);
          syncMediaSession(slot.track);
          requestWakeLock();
        })
        .catch(() => {
          setIsPlaying(false);
        });
    };

    if (needsNewSrc) {
      audio.onloadedmetadata = () => {
        applySeekAndPlay();
      };
    }
    applySeekAndPlay();
  };

  const handleTogglePlay = () => {
    const audio = audioRef.current;
    if (!audio) return;

    if (isPlaying) {
      userWantsPlayRef.current = false;
      audio.pause();
      setIsPlaying(false);
      return;
    }

    userWantsPlayRef.current = true;
    tuneToLiveStream(0);
  };

  // Botón Siguiente (bloqueado durante anuncios/spots)
  const handleManualSkip = () => {
    if (currentTrack?.isSpot) return;
    userWantsPlayRef.current = true;
    // Avanza un bloque completo para caer en la siguiente pista (o en el spot si toca cada 2 canciones)
    const currentSlot = getLiveSyncedSlot(0);
    const jump = currentSlot ? currentSlot.remainingSeconds + 1 : DEFAULT_SONG_DURATION_SEC;
    tuneToLiveStream(jump);
  };

  // Vigía continuo (Watchdog): evita que la música se detenga en celular y actualiza cuenta regresiva del spot
  useEffect(() => {
    const interval = window.setInterval(() => {
      if (currentTrack?.isSpot) {
        setSpotCountdown((prev) => (prev > 1 ? prev - 1 : 0));
      }

      const audio = audioRef.current;
      if (!audio || !userWantsPlayRef.current) return;

      // Si el usuario quiere escuchar pero el audio se pausó o quedó atascado en segundo plano, reanudar
      if (audio.paused && !audio.ended) {
        audio
          .play()
          .then(() => setIsPlaying(true))
          .catch(() => tuneToLiveStream(1));
      }
    }, 1000);

    return () => window.clearInterval(interval);
  }, [currentTrack]);

  // Mostrar título sincronizado en vivo desde que abre la app (sin auto-play)
  useEffect(() => {
    if (!isPlaying) {
      const initialSlot = getLiveSyncedSlot(0);
      if (initialSlot) setCurrentTrack(initialSlot.track);
    }
  }, [masterTimeline, radioLiveActive, radioLiveTitle, radioLiveUrl]);

  const isSpotPlaying = Boolean(currentTrack?.isSpot);

  const sectionLabel = radioLiveActive
    ? "🔴 Transmisión en Vivo · Sincronizada"
    : isSpotPlaying
    ? `📢 Espacio Aliado · No se puede saltar${spotCountdown > 0 ? ` (${spotCountdown}s)` : ""}`
    : `🔴 Radio en Vivo · Aleatorio sin repetición`;

  return (
    <div className="min-h-screen bg-background pb-40 text-foreground">
      {/* Motor de audio único permanente con autorecuperación en móvil */}
      <audio
        ref={audioRef}
        preload="auto"
        onEnded={() => {
          if (userWantsPlayRef.current) tuneToLiveStream(1);
        }}
        onStalled={() => {
          if (userWantsPlayRef.current && audioRef.current) {
            audioRef.current.play().catch(() => tuneToLiveStream(2));
          }
        }}
        onError={() => {
          if (userWantsPlayRef.current && !radioLiveActive) {
            tuneToLiveStream(DEFAULT_SONG_DURATION_SEC);
          }
        }}
      />
      <audio ref={preloadRef} preload="metadata" className="hidden" />

      {/* ENCABEZADO SUPERIOR FIJO + BARRA DE BÚSQUEDA GRANDE ARRIBA */}
      <header className="sticky top-0 z-40 border-b border-white/10 bg-slate-950/95 text-white shadow-md backdrop-blur-md">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-3 pt-2.5 pb-2 md:px-6">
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

        {/* Barra de búsqueda grande fijada arriba */}
        <div className="mx-auto max-w-6xl px-3 pb-3 md:px-6">
          <div className="flex items-center gap-2.5 rounded-2xl border-2 border-amber-400/60 bg-white px-4 py-2.5 text-slate-950 shadow-inner focus-within:border-amber-400">
            <Search className="h-5 w-5 shrink-0 text-slate-500" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => onSearchChange(e.target.value)}
              placeholder="Buscar comercios, promociones, café, clases en Cholula..."
              className="w-full bg-transparent text-sm font-semibold text-slate-950 placeholder:text-slate-500 focus:outline-none sm:text-base"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => onSearchChange("")}
                className="rounded-lg bg-slate-200 px-2.5 py-1 text-xs font-extrabold text-slate-800 hover:bg-slate-300 cursor-pointer"
              >
                Limpiar
              </button>
            )}
          </div>
        </div>
      </header>

      {/* CONTENIDO PRINCIPAL */}
      <main>{children}</main>

      {/* DOCK INFERIOR FIJO: Radio en Vivo Sincronizada + Iconos del Menú */}
      <div className="fixed inset-x-0 bottom-0 z-40 shadow-2xl">
        <div
          className={`${
            isSpotPlaying
              ? "bg-amber-600"
              : radioLiveActive
              ? "bg-red-700"
              : "bg-red-600"
          } px-3 py-2.5 text-white transition-colors`}
        >
          <div className="mx-auto flex max-w-6xl items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              {/* Botón Play/Pause Grande */}
              <button
                type="button"
                onClick={handleTogglePlay}
                aria-label={isPlaying ? "Pausar radio" : "Sintonizar radio en vivo"}
                className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full border-2 border-slate-950 bg-white text-slate-950 shadow-md transition-transform active:scale-95 cursor-pointer"
              >
                {isPlaying ? (
                  <Pause className="h-6 w-6 fill-current" />
                ) : (
                  <Play className="ml-0.5 h-6 w-6 fill-current" />
                )}
              </button>

              {/* Botón Siguiente (se oculta/bloquea automáticamente durante los anuncios) */}
              {!isSpotPlaying ? (
                <button
                  type="button"
                  onClick={handleManualSkip}
                  aria-label="Siguiente pista"
                  className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-black/25 text-white hover:bg-black/40 cursor-pointer"
                >
                  <SkipForward className="h-5 w-5 fill-current" />
                </button>
              ) : (
                <div
                  title="Anuncio en curso"
                  className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-black/30 text-white/90"
                >
                  <Lock className="h-4 w-4" />
                </div>
              )}
            </div>

            {/* Nombre de la canción / anuncio y estado en vivo */}
            <div className="min-w-0 flex-1">
              <p className="truncate font-display text-sm font-extrabold text-white sm:text-base">
                {radioLiveActive
                  ? radioLiveTitle
                  : currentTrack?.title || "Radio Mi Publiciudad"}
              </p>
              <p className="truncate text-[11px] font-semibold text-white/95">
                {sectionLabel}
              </p>
            </div>

            {/* Indicador EN VIVO */}
            <div className="flex shrink-0 items-center gap-1.5 rounded-full bg-black/30 px-3 py-1.5 text-[11px] font-extrabold text-white">
              {isSpotPlaying ? (
                <>
                  <Volume2 className="h-3.5 w-3.5 animate-pulse" />
                  <span>SPOT</span>
                </>
              ) : (
                <>
                  <Radio className="h-3.5 w-3.5 animate-pulse text-amber-300" />
                  <span>EN VIVO</span>
                </>
              )}
            </div>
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
