import { useCallback, useEffect, useRef, useState } from "react";
import {
  CloudSun,
  Download,
  Gamepad2,
  Home,
  MoreVertical,
  Pause,
  Play,
  Radio,
  Search,
  Share,
  SkipForward,
  Volume2,
  X,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { B2B_WHATSAPP_URL, RADIO_SPONSOR_WHATSAPP_URL } from "@/data/directory";
import {
  RADIO_CONTROL_CSV_URL,
  RADIO_PLAYLIST,
  RADIO_SCHEDULE_CSV_URL,
  RADIO_SHEET_CSV_URL,
  RADIO_SPOTS_CSV_URL,
  RADIO_STREAM_URL,
  type RadioTrack,
} from "@/config";

export type MobileTabId = "inicio" | "explorar" | "jugar" | "radio";

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
}

interface SongLibraryItem extends RadioTrack {
  channel: string;
}

interface QueueItem extends RadioTrack {
  isSpot?: boolean;
  isProgram?: boolean;
}

interface ScheduledBlock {
  day: string;
  startMinutes: number;
  endMinutes: number;
  type: "podcast" | "musica";
  title: string;
  channel: string;
  items: QueueItem[];
}

interface LocalWeather {
  temp: number;
  label: string;
}

const SONGS_PER_AD_BREAK = 3;
const MAX_SKIPS_PER_WINDOW = 3;
const SKIP_WINDOW_MS = 10 * 60 * 1000;
const RADIO_WAS_PLAYING_KEY = "mi_publiciudad_radio_active_v2";
const SKIP_TIMESTAMPS_KEY = "mi_publiciudad_skip_timestamps_v2";
const PLAYED_SONGS_KEY = "mi_publiciudad_played_songs_v2";

const DAY_NAMES_ES = [
  "domingo",
  "lunes",
  "martes",
  "miercoles",
  "jueves",
  "viernes",
  "sabado",
];

function describeWeatherCode(code: number): string {
  if (code === 0) return "Despejado";
  if (code <= 3) return "Parcialmente nublado";
  if (code <= 48) return "Neblina";
  if (code <= 67) return "Llovizna";
  if (code <= 82) return "Lluvia";
  return "Tormenta";
}

function normalizeText(value: string): string {
  return value
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .trim();
}

function parseTimeToMinutes(hhmm: string): number {
  const [h, m] = hhmm.split(":").map((n) => Number.parseInt(n, 10));
  if (!Number.isFinite(h) || !Number.isFinite(m)) return -1;
  return h * 60 + m;
}

function randomShuffle<T>(items: T[]): T[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function getPlayedSongIds(): string[] {
  try {
    const raw = window.localStorage.getItem(PLAYED_SONGS_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function markSongAsPlayed(src: string) {
  try {
    const current = getPlayedSongIds();
    if (!current.includes(src)) {
      window.localStorage.setItem(PLAYED_SONGS_KEY, JSON.stringify([...current, src]));
    }
  } catch {
    // Ignore storage errors
  }
}

function clearPlayedSongIds() {
  try {
    window.localStorage.removeItem(PLAYED_SONGS_KEY);
  } catch {
    // Ignore storage errors
  }
}

function parseControlCsv(csvText: string): string {
  const lines = csvText
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean);

  for (let i = 1; i < lines.length; i++) {
    const cols = lines[i]
      .split(/,(?=(?:(?:[^"]*"){2})*[^"]*$)/)
      .map((cell) => cell.replace(/^"|"$/g, "").trim());

    if (normalizeText(cols[0] || "") === "channel_activo" && cols[1]) {
      return normalizeText(cols[1]);
    }
  }
  return "todos";
}

function parseRadioCsv(csvText: string): SongLibraryItem[] {
  const lines = csvText
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean);

  if (lines.length <= 1) return [];

  const tracks: SongLibraryItem[] = [];

  for (let i = 1; i < lines.length; i++) {
    const cols = lines[i]
      .split(/,(?=(?:(?:[^"]*"){2})*[^"]*$)/)
      .map((cell) => cell.replace(/^"|"$/g, "").trim());

    const title = cols[1];
    const artist = cols[2];
    const channel = normalizeText(cols[3] || "general");
    const url = cols[4];

    if (title && url) {
      tracks.push({
        src: url,
        title,
        artist: artist || "Radio Mi Publiciudad",
        channel: channel || "general",
      });
    }
  }

  return tracks;
}

function parseSpotsCsv(csvText: string): QueueItem[] {
  const lines = csvText
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean);

  if (lines.length <= 1) return [];

  const weightedSpots: QueueItem[] = [];

  for (let i = 1; i < lines.length; i++) {
    const cols = lines[i]
      .split(/,(?=(?:(?:[^"]*"){2})*[^"]*$)/)
      .map((cell) => cell.replace(/^"|"$/g, "").trim());

    const title = cols[1];
    const client = cols[2];
    const url = cols[3];
    const rawWeight = Number.parseInt(cols[4] || "1", 10);
    const weight = Number.isFinite(rawWeight) && rawWeight > 0 ? Math.min(rawWeight, 10) : 1;

    if (title && url) {
      for (let w = 0; w < weight; w++) {
        weightedSpots.push({
          src: url,
          title,
          artist: client || "Patrocinador Oficial",
          isSpot: true,
        });
      }
    }
  }

  return weightedSpots;
}

function parseScheduleCsv(csvText: string): ScheduledBlock[] {
  const lines = csvText
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean);

  if (lines.length <= 1) return [];

  const blocks: ScheduledBlock[] = [];

  for (let i = 1; i < lines.length; i++) {
    const cols = lines[i]
      .split(/,(?=(?:(?:[^"]*"){2})*[^"]*$)/)
      .map((cell) => cell.replace(/^"|"$/g, "").trim());

    const day = normalizeText(cols[0] || "");
    const startMinutes = parseTimeToMinutes(cols[1] || "");
    const endMinutes = parseTimeToMinutes(cols[2] || "");
    const rawType = normalizeText(cols[3] || "podcast");
    const type: "podcast" | "musica" = rawType === "musica" ? "musica" : "podcast";
    const title = cols[4] || "Programa Especial";
    const channel = normalizeText(cols[5] || "");
    const p1 = cols[6] || "";
    const p2 = cols[7] || "";
    const p3 = cols[8] || "";
    const spotUrl = cols[9] || "";

    if (!day || startMinutes < 0 || endMinutes <= startMinutes) continue;

    if (type === "musica") {
      blocks.push({
        day,
        startMinutes,
        endMinutes,
        type: "musica",
        title,
        channel,
        items: [],
      });
      continue;
    }

    if (!p1) continue;

    const items: QueueItem[] = [];
    const hasMultipleParts = Boolean(p2 || p3);

    items.push({
      src: p1,
      title: hasMultipleParts ? `${title} · Parte 1` : title,
      artist: title,
      isProgram: true,
    });

    if (spotUrl) {
      items.push({
        src: spotUrl,
        title: "Corte Patrocinado",
        artist: title,
        isSpot: true,
      });
    }

    if (p2) {
      items.push({
        src: p2,
        title: `${title} · Parte 2`,
        artist: title,
        isProgram: true,
      });
      if (spotUrl) {
        items.push({
          src: spotUrl,
          title: "Corte Patrocinado",
          artist: title,
          isSpot: true,
        });
      }
    }

    if (p3) {
      items.push({
        src: p3,
        title: `${title} · Parte 3`,
        artist: title,
        isProgram: true,
      });
    }

    blocks.push({
      day,
      startMinutes,
      endMinutes,
      type: "podcast",
      title,
      channel,
      items,
    });
  }

  return blocks;
}

function buildNonRepeatingQueue(
  songs: SongLibraryItem[],
  spots: QueueItem[],
  channelFilter = "",
): QueueItem[] {
  const cleanChannel = normalizeText(channelFilter);
  let matchingSongs = songs;

  if (cleanChannel === "navidad") {
    matchingSongs = songs.filter((s) => s.channel === "navidad");
  } else if (cleanChannel === "general") {
    matchingSongs = songs.filter((s) => s.channel !== "navidad");
  }

  const pool = matchingSongs.length > 0 ? matchingSongs : songs;
  const playedSet = new Set(getPlayedSongIds());
  let unplayed = pool.filter((s) => !playedSet.has(s.src));

  if (unplayed.length === 0) {
    clearPlayedSongIds();
    unplayed = [...pool];
  }

  const shuffledSongs = randomShuffle(unplayed);
  if (spots.length === 0) {
    return shuffledSongs.map((song) => ({ ...song, isSpot: false }));
  }

  const shuffledSpots = randomShuffle(spots);
  const queue: QueueItem[] = [];
  let spotCursor = 0;

  shuffledSongs.forEach((song, index) => {
    queue.push({ ...song, isSpot: false });
    if ((index + 1) % SONGS_PER_AD_BREAK === 0) {
      const spot = shuffledSpots[spotCursor % shuffledSpots.length];
      queue.push(spot);
      spotCursor += 1;
    }
  });

  return queue;
}

function getActiveScheduledBlock(blocks: ScheduledBlock[]): ScheduledBlock | null {
  const now = new Date();
  const today = DAY_NAMES_ES[now.getDay()];
  const currentMinutes = now.getHours() * 60 + now.getMinutes();

  const exactDayMatch = blocks.find(
    (b) => b.day === today && currentMinutes >= b.startMinutes && currentMinutes < b.endMinutes,
  );
  if (exactDayMatch) return exactDayMatch;

  return (
    blocks.find(
      (b) =>
        (b.day === "todos" || b.day === "diario") &&
        currentMinutes >= b.startMinutes &&
        currentMinutes < b.endMinutes,
    ) ?? null
  );
}

function getRecentSkipTimestamps(): number[] {
  try {
    const raw = window.localStorage.getItem(SKIP_TIMESTAMPS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as number[];
    const cutoff = Date.now() - SKIP_WINDOW_MS;
    return Array.isArray(parsed) ? parsed.filter((ts) => ts > cutoff) : [];
  } catch {
    return [];
  }
}

function recordSkipTimestamp(): number[] {
  const updated = [...getRecentSkipTimestamps(), Date.now()];
  try {
    window.localStorage.setItem(SKIP_TIMESTAMPS_KEY, JSON.stringify(updated));
  } catch {
    // Ignore storage errors
  }
  return updated;
}

interface TopNavigationProps {
  onNavigateSection: (sectionId: string) => void;
}

export function TopNavigation({ onNavigateSection }: TopNavigationProps) {
  const [isStandalone, setIsStandalone] = useState(false);
  const [isIos, setIsIos] = useState(false);
  const [showInstallHelp, setShowInstallHelp] = useState(false);
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [weather, setWeather] = useState<LocalWeather | null>(null);

  useEffect(() => {
    let cancelled = false;
    fetch(
      "https://api.open-meteo.com/v1/forecast?latitude=19.063&longitude=-98.306&current=temperature_2m,weather_code&timezone=America%2FMexico_City",
    )
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (cancelled || !data?.current) return;
        const temp = Math.round(Number(data.current.temperature_2m));
        const code = Number(data.current.weather_code ?? 0);
        if (Number.isFinite(temp)) {
          setWeather({ temp, label: describeWeatherCode(code) });
        }
      })
      .catch(() => {});

    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    const standalone =
      window.matchMedia("(display-mode: standalone)").matches ||
      (window.navigator as Navigator & { standalone?: boolean }).standalone === true;
    setIsStandalone(standalone);

    const iosDevice = /iphone|ipad|ipod/i.test(window.navigator.userAgent);
    setIsIos(iosDevice);

    const handleBeforeInstallPrompt = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e as BeforeInstallPromptEvent);
      setShowInstallHelp(false);
    };

    const handleAppInstalled = () => {
      setIsStandalone(true);
      setDeferredPrompt(null);
      setShowInstallHelp(false);
    };

    window.addEventListener("beforeinstallprompt", handleBeforeInstallPrompt);
    window.addEventListener("appinstalled", handleAppInstalled);

    return () => {
      window.removeEventListener("beforeinstallprompt", handleBeforeInstallPrompt);
      window.removeEventListener("appinstalled", handleAppInstalled);
    };
  }, []);

  const handleInstallClick = async () => {
    if (deferredPrompt) {
      await deferredPrompt.prompt();
      const { outcome } = await deferredPrompt.userChoice;
      if (outcome === "accepted") {
        setIsStandalone(true);
      }
      setDeferredPrompt(null);
      return;
    }

    setShowInstallHelp((prev) => !prev);
  };

  return (
    <header className="sticky top-0 z-30 border-b border-navy-muted/60 bg-navy/95 text-navy-foreground backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-2 px-3 md:px-6">
        <a
          href="#inicio"
          onClick={(e) => {
            e.preventDefault();
            onNavigateSection("inicio");
          }}
          className="flex min-w-0 items-center gap-2.5"
        >
          <img
            src="/icon-192.png"
            alt="Logo Mi Publiciudad"
            className="h-9 w-9 shrink-0 rounded-xl shadow-xs md:h-10 md:w-10"
          />
          <div className="min-w-0 leading-tight">
            <span className="block truncate font-display text-base font-extrabold tracking-tight text-navy-foreground sm:text-lg">
              Mi Publiciudad
            </span>
            {weather ? (
              <span className="inline-flex items-center gap-1 truncate text-[11px] font-medium text-reward">
                <CloudSun className="h-3 w-3 shrink-0" />
                Cholula · {weather.temp}°C · {weather.label}
              </span>
            ) : (
              <span className="block truncate text-[10px] font-medium text-reward/90">
                Comunidad local · Cholula y Puebla
              </span>
            )}
          </div>
        </a>

        <nav aria-label="Navegación principal" className="hidden items-center gap-6 md:flex">
          <button
            type="button"
            onClick={() => onNavigateSection("radio-local")}
            className="text-sm font-medium text-navy-foreground/85 cursor-pointer transition-colors hover:text-reward"
          >
            Radio en Vivo
          </button>
          <button
            type="button"
            onClick={() => onNavigateSection("juega-y-gana")}
            className="text-sm font-medium text-navy-foreground/85 cursor-pointer transition-colors hover:text-reward"
          >
            Zona de Juegos
          </button>
          <button
            type="button"
            onClick={() => onNavigateSection("directorio")}
            className="text-sm font-medium text-navy-foreground/85 cursor-pointer transition-colors hover:text-reward"
          >
            Directorio
          </button>
        </nav>

        <div className="flex shrink-0 items-center gap-2">
          {!isStandalone ? (
            <button
              type="button"
              onClick={() => void handleInstallClick()}
              className="inline-flex h-9 items-center gap-1.5 rounded-full bg-emerald-500 px-3 text-xs font-extrabold text-white shadow-md cursor-pointer transition-transform active:scale-95 hover:bg-emerald-400 md:h-10 md:px-4 md:text-sm"
            >
              <Download className="h-3.5 w-3.5 shrink-0" />
              <span>App</span>
            </button>
          ) : null}

          <Button
            variant="reward"
            size="sm"
            className="h-9 rounded-full px-3.5 text-xs font-bold md:h-10 md:px-5 md:text-sm"
            asChild
          >
            <a href={B2B_WHATSAPP_URL} target="_blank" rel="noreferrer">
              Anúnciate
            </a>
          </Button>
        </div>
      </div>

      {showInstallHelp ? (
        <div className="border-t border-navy-muted bg-navy-muted px-4 py-3 text-xs text-navy-foreground">
          <div className="mx-auto flex max-w-6xl items-center justify-between gap-3">
            {isIos ? (
              <p className="leading-relaxed">
                📲 Para instalar en iPhone: toca el ícono{" "}
                <Share className="mx-0.5 inline h-3.5 w-3.5 text-reward" />{" "}
                <strong>Compartir</strong> abajo en Safari y selecciona{" "}
                <strong>Agregar a inicio</strong>.
              </p>
            ) : (
              <p className="leading-relaxed">
                📲 Para instalar en Android: toca el menú{" "}
                <MoreVertical className="mx-0.5 inline h-3.5 w-3.5 text-reward" />{" "}
                <strong>(3 puntos)</strong> arriba a la derecha en Chrome y elige{" "}
                <strong>Agregar a pantalla principal</strong> o <strong>Instalar aplicación</strong>.
              </p>
            )}
            <button
              type="button"
              onClick={() => setShowInstallHelp(false)}
              aria-label="Cerrar instrucciones de instalación"
              className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-navy text-navy-foreground/80 cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>
      ) : null}
    </header>
  );
}

interface TopHeroRadioPlayerProps {
  isRadioPlaying: boolean;
  onToggleRadio: () => void;
  radioHighlighted: boolean;
}

export function TopHeroRadioPlayer({
  isRadioPlaying,
  onToggleRadio,
  radioHighlighted,
}: TopHeroRadioPlayerProps) {
  const audioARef = useRef<HTMLAudioElement | null>(null);
  const audioBRef = useRef<HTMLAudioElement | null>(null);
  const activeDeckRef = useRef<"A" | "B">("A");
  const keepAliveCtxRef = useRef<AudioContext | null>(null);

  const initialSongs: SongLibraryItem[] =
    RADIO_PLAYLIST.length > 0
      ? RADIO_PLAYLIST.map((t) => ({ ...t, channel: "navidad" }))
      : RADIO_STREAM_URL
        ? [{ src: RADIO_STREAM_URL, title: "Radio Mi Publiciudad", channel: "general" }]
        : [];

  const [songsLibrary, setSongsLibrary] = useState<SongLibraryItem[]>(initialSongs);
  const [spotsLibrary, setSpotsLibrary] = useState<QueueItem[]>([]);
  const [scheduledBlocks, setScheduledBlocks] = useState<ScheduledBlock[]>([]);
  const [controlChannel, setControlChannel] = useState<string>("todos");
  const [activeShowTitle, setActiveShowTitle] = useState<string>("Radio Mi Publiciudad");
  const [activeQueue, setActiveQueue] = useState<QueueItem[]>(() =>
    buildNonRepeatingQueue(initialSongs, [], "todos"),
  );
  const [trackIndex, setTrackIndex] = useState<number>(0);
  const [skipsRemaining, setSkipsRemaining] = useState<number>(() =>
    Math.max(0, MAX_SKIPS_PER_WINDOW - getRecentSkipTimestamps().length),
  );
  const [skipNotice, setSkipNotice] = useState<string>("");

  const songsLibraryRef = useRef<SongLibraryItem[]>(songsLibrary);
  const spotsLibraryRef = useRef<QueueItem[]>(spotsLibrary);
  const scheduledBlocksRef = useRef<ScheduledBlock[]>(scheduledBlocks);
  const controlChannelRef = useRef<string>(controlChannel);
  const activeQueueRef = useRef<QueueItem[]>(activeQueue);
  const trackIndexRef = useRef<number>(trackIndex);
  const isPlayingRef = useRef<boolean>(isRadioPlaying);

  songsLibraryRef.current = songsLibrary;
  spotsLibraryRef.current = spotsLibrary;
  scheduledBlocksRef.current = scheduledBlocks;
  controlChannelRef.current = controlChannel;
  activeQueueRef.current = activeQueue;
  trackIndexRef.current = trackIndex;
  isPlayingRef.current = isRadioPlaying;

  // Mantiene vivo el hilo de audio del navegador cuando se apaga la pantalla del celular
  const startBackgroundAudioHeartbeat = useCallback(() => {
    try {
      const AudioCtx =
        window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return;

      if (!keepAliveCtxRef.current) {
        const ctx = new AudioCtx();
        const buffer = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
        const source = ctx.createBufferSource();
        source.buffer = buffer;
        source.loop = true;
        const gain = ctx.createGain();
        gain.gain.value = 0.0001;
        source.connect(gain);
        gain.connect(ctx.destination);
        source.start();
        keepAliveCtxRef.current = ctx;
      } else if (keepAliveCtxRef.current.state === "suspended") {
        void keepAliveCtxRef.current.resume();
      }
    } catch {
      // Ignore WebAudio restrictions
    }
  }, []);

  const getActiveAudio = useCallback(() => {
    return activeDeckRef.current === "A" ? audioARef.current : audioBRef.current;
  }, []);

  const getStandbyAudio = useCallback(() => {
    return activeDeckRef.current === "A" ? audioBRef.current : audioARef.current;
  }, []);

  useEffect(() => {
    const timer = window.setInterval(() => {
      const used = getRecentSkipTimestamps().length;
      setSkipsRemaining(Math.max(0, MAX_SKIPS_PER_WINDOW - used));
    }, 15000);
    return () => window.clearInterval(timer);
  }, []);

  useEffect(() => {
    if (!RADIO_SHEET_CSV_URL) return;

    let cancelled = false;

    const controlPromise = RADIO_CONTROL_CSV_URL
      ? fetch(RADIO_CONTROL_CSV_URL)
          .then((res) => (res.ok ? res.text() : ""))
          .then((csvText) => (csvText ? parseControlCsv(csvText) : "todos"))
          .catch(() => "todos")
      : Promise.resolve("todos");

    const songsPromise = fetch(RADIO_SHEET_CSV_URL)
      .then((res) => (res.ok ? res.text() : ""))
      .then((csvText) => (csvText ? parseRadioCsv(csvText) : []))
      .catch(() => [] as SongLibraryItem[]);

    const spotsPromise = RADIO_SPOTS_CSV_URL
      ? fetch(RADIO_SPOTS_CSV_URL)
          .then((res) => (res.ok ? res.text() : ""))
          .then((csvText) => (csvText ? parseSpotsCsv(csvText) : []))
          .catch(() => [] as QueueItem[])
      : Promise.resolve([] as QueueItem[]);

    const schedulePromise = RADIO_SCHEDULE_CSV_URL
      ? fetch(RADIO_SCHEDULE_CSV_URL)
          .then((res) => (res.ok ? res.text() : ""))
          .then((csvText) => (csvText ? parseScheduleCsv(csvText) : []))
          .catch(() => [] as ScheduledBlock[])
      : Promise.resolve([] as ScheduledBlock[]);

    Promise.all([controlPromise, songsPromise, spotsPromise, schedulePromise]).then(
      ([activeChannelFromSheet, sheetSongs, sheetSpots, blocks]) => {
        if (cancelled) return;
        const baseSongs = sheetSongs.length > 0 ? sheetSongs : initialSongs;
        setControlChannel(activeChannelFromSheet);
        setSongsLibrary(baseSongs);
        setSpotsLibrary(sheetSpots);
        setScheduledBlocks(blocks);

        controlChannelRef.current = activeChannelFromSheet;
        songsLibraryRef.current = baseSongs;
        spotsLibraryRef.current = sheetSpots;
        scheduledBlocksRef.current = blocks;

        const activeBlock = getActiveScheduledBlock(blocks);
        if (activeBlock && activeBlock.type === "podcast" && activeBlock.items.length > 0) {
          activeQueueRef.current = activeBlock.items;
          setActiveQueue(activeBlock.items);
          setActiveShowTitle(activeBlock.title);
          setTrackIndex(0);
          return;
        }

        const effectiveChannel =
          activeBlock?.type === "musica" && activeBlock.channel
            ? activeBlock.channel
            : activeChannelFromSheet;

        const freshQueue = buildNonRepeatingQueue(baseSongs, sheetSpots, effectiveChannel);
        if (freshQueue.length > 0) {
          activeQueueRef.current = freshQueue;
          setActiveQueue(freshQueue);
          setActiveShowTitle(
            activeBlock?.title ||
              (effectiveChannel === "navidad"
                ? "Radio Mi Publiciudad · Especial Navideño"
                : "Radio Mi Publiciudad"),
          );
          if (!isPlayingRef.current) {
            trackIndexRef.current = 0;
            setTrackIndex(0);
          }
        }
      },
    );

    return () => {
      cancelled = true;
    };
  }, []);

  const currentTrack = activeQueue[trackIndex];

  const preloadNextTrack = useCallback(
    (list: QueueItem[], currentIdx: number) => {
      const standby = getStandbyAudio();
      if (!standby || list.length <= 1) return;
      const nextItem = list[(currentIdx + 1) % list.length];
      if (nextItem?.src) {
        standby.pause();
        standby.src = nextItem.src;
        standby.load();
      }
    },
    [getStandbyAudio],
  );

  const playTrackAtIndex = useCallback(
    (idx: number, overrideList?: QueueItem[], usePreloadedStandby = false) => {
      const list = overrideList ?? activeQueueRef.current;
      if (list.length === 0) return;

      const safeIdx = ((idx % list.length) + list.length) % list.length;
      const item = list[safeIdx];
      if (!item?.src) return;

      startBackgroundAudioHeartbeat();

      let targetAudio = getActiveAudio();
      const standbyAudio = getStandbyAudio();

      if (usePreloadedStandby && standbyAudio && standbyAudio.src) {
        targetAudio?.pause();
        activeDeckRef.current = activeDeckRef.current === "A" ? "B" : "A";
        targetAudio = standbyAudio;
      } else if (targetAudio) {
        standbyAudio?.pause();
        targetAudio.src = item.src;
        targetAudio.load();
      }

      if (!targetAudio) return;

      trackIndexRef.current = safeIdx;
      setTrackIndex(safeIdx);

      if (!item.isSpot && !item.isProgram) {
        markSongAsPlayed(item.src);
      }

      preloadNextTrack(list, safeIdx);

      if ("mediaSession" in navigator) {
        navigator.mediaSession.playbackState = "playing";
      }

      void targetAudio.play().catch(() => {
        // Reintento inmediato si la red tarda en responder desde Archive.org
        window.setTimeout(() => {
          void targetAudio?.play().catch(() => {});
        }, 400);
      });
    },
    [getActiveAudio, getStandbyAudio, preloadNextTrack, startBackgroundAudioHeartbeat],
  );

  const advanceToNextTrack = useCallback(
    (usePreloaded = true) => {
      const list = activeQueueRef.current;
      if (list.length === 0) return;

      const nextIdx = trackIndexRef.current + 1;
      if (nextIdx >= list.length) {
        // Se terminó toda la lista sin repetir: reconstruir nueva ronda barajada
        const rebuilt = buildNonRepeatingQueue(
          songsLibraryRef.current,
          spotsLibraryRef.current,
          controlChannelRef.current,
        );
        activeQueueRef.current = rebuilt;
        setActiveQueue(rebuilt);
        playTrackAtIndex(0, rebuilt, false);
        return;
      }

      playTrackAtIndex(nextIdx, list, usePreloaded);
    },
    [playTrackAtIndex],
  );

  const handleManualNextTrack = useCallback(() => {
    const recentSkips = getRecentSkipTimestamps();
    if (recentSkips.length >= MAX_SKIPS_PER_WINDOW) {
      setSkipNotice("Límite de 3 saltos cada 10 min alcanzado (Radio en Vivo)");
      setSkipsRemaining(0);
      window.setTimeout(() => setSkipNotice(""), 3500);
      return;
    }

    const updated = recordSkipTimestamp();
    setSkipsRemaining(Math.max(0, MAX_SKIPS_PER_WINDOW - updated.length));

    const list = activeQueueRef.current;
    if (list.length === 0) return;
    const nextIdx = (trackIndexRef.current + 1) % list.length;

    if (isPlayingRef.current) {
      playTrackAtIndex(nextIdx, list, true);
    } else {
      trackIndexRef.current = nextIdx;
      setTrackIndex(nextIdx);
    }
  }, [playTrackAtIndex]);

  useEffect(() => {
    try {
      window.localStorage.setItem(RADIO_WAS_PLAYING_KEY, isRadioPlaying ? "1" : "0");
    } catch {
      // Ignore storage errors
    }

    if (!isRadioPlaying) {
      audioARef.current?.pause();
      audioBRef.current?.pause();
      if ("mediaSession" in navigator) {
        navigator.mediaSession.playbackState = "paused";
      }
      return;
    }

    playTrackAtIndex(trackIndexRef.current, activeQueueRef.current, false);
  }, [isRadioPlaying, playTrackAtIndex]);

  useEffect(() => {
    if (typeof navigator === "undefined" || !("mediaSession" in navigator) || !currentTrack) {
      return;
    }

    navigator.mediaSession.metadata = new MediaMetadata({
      title: currentTrack.isSpot ? `📢 ${currentTrack.title}` : currentTrack.title,
      artist: currentTrack.artist || activeShowTitle,
      album: "Mi Publiciudad · Radio y Comunidad Local",
      artwork: [
        { src: "/icon-192.png", sizes: "192x192", type: "image/png" },
        { src: "/icon-512.png", sizes: "512x512", type: "image/png" },
      ],
    });

    navigator.mediaSession.setActionHandler("play", () => {
      if (!isPlayingRef.current) {
        onToggleRadio();
      } else {
        void getActiveAudio()?.play();
      }
    });
    navigator.mediaSession.setActionHandler("pause", () => {
      if (isPlayingRef.current) onToggleRadio();
    });
    navigator.mediaSession.setActionHandler("nexttrack", () => {
      handleManualNextTrack();
    });
  }, [currentTrack, activeShowTitle, onToggleRadio, handleManualNextTrack, getActiveAudio]);

  return (
    <section
      id="radio-local"
      aria-label="Radio Mi Publiciudad en vivo"
      className="sticky top-16 z-20 border-b border-white/10 bg-navy/95 px-3 py-2.5 backdrop-blur-md md:px-6 md:py-3"
    >
      <div
        className={`mx-auto max-w-6xl overflow-hidden rounded-2xl border border-reward/35 bg-gradient-to-r from-navy via-navy to-navy-muted px-3.5 py-2.5 text-navy-foreground shadow-lg transition-all md:px-5 md:py-3 ${
          radioHighlighted ? "ring-2 ring-reward" : ""
        }`}
      >
        {/* Doble canal de audio A/B para salto instantáneo en pantalla bloqueada */}
        <audio
          ref={audioARef}
          onEnded={() => {
            if (isPlayingRef.current && activeDeckRef.current === "A") {
              advanceToNextTrack(true);
            }
          }}
          onError={() => {
            if (isPlayingRef.current && activeDeckRef.current === "A") {
              advanceToNextTrack(false);
            }
          }}
          preload="auto"
          playsInline
        />
        <audio
          ref={audioBRef}
          onEnded={() => {
            if (isPlayingRef.current && activeDeckRef.current === "B") {
              advanceToNextTrack(true);
            }
          }}
          onError={() => {
            if (isPlayingRef.current && activeDeckRef.current === "B") {
              advanceToNextTrack(false);
            }
          }}
          preload="auto"
          playsInline
        />

        {skipNotice ? (
          <div className="mb-3 rounded-xl border border-reward/30 bg-navy-muted/90 px-3 py-1.5 text-center text-xs font-semibold text-reward">
            {skipNotice}
          </div>
        ) : null}

        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-3.5 md:gap-4">
            <button
              type="button"
              onClick={onToggleRadio}
              aria-label={
                isRadioPlaying ? "Pausar Radio Mi Publiciudad" : "Escuchar Radio Mi Publiciudad"
              }
              className="flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl bg-primary text-primary-foreground shadow-lg cursor-pointer transition-transform active:scale-95 hover:bg-primary/90 md:h-20 md:w-20"
            >
              {isRadioPlaying ? (
                <Pause className="h-8 w-8 fill-current" />
              ) : (
                <Play className="h-8 w-8 translate-x-0.5 fill-current" />
              )}
            </button>

            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-reward/20 px-2.5 py-0.5 text-[11px] font-extrabold uppercase tracking-wider text-reward">
                  <span className="h-2 w-2 rounded-full bg-reward animate-pulse" />
                  {currentTrack?.isSpot
                    ? "Spot Comercial"
                    : currentTrack?.isProgram
                      ? "Podcast"
                      : "Señal en Vivo"}
                </span>
                <span className="truncate text-xs font-bold text-navy-foreground/85 md:text-sm">
                  {currentTrack?.isSpot ? currentTrack.artist : activeShowTitle}
                </span>
                <div aria-hidden="true" className="flex h-4 shrink-0 items-end gap-0.5">
                  <span
                    className={`w-1 rounded-full bg-reward transition-all ${
                      isRadioPlaying ? "h-full eq-bar" : "h-1.5 opacity-45"
                    }`}
                    style={{ animationDelay: "0ms" }}
                  />
                  <span
                    className={`w-1 rounded-full bg-primary transition-all ${
                      isRadioPlaying ? "h-full eq-bar" : "h-3 opacity-45"
                    }`}
                    style={{ animationDelay: "180ms" }}
                  />
                  <span
                    className={`w-1 rounded-full bg-reward transition-all ${
                      isRadioPlaying ? "h-full eq-bar" : "h-1.5 opacity-45"
                    }`}
                    style={{ animationDelay: "340ms" }}
                  />
                  <span
                    className={`w-1 rounded-full bg-primary transition-all ${
                      isRadioPlaying ? "h-full eq-bar" : "h-2.5 opacity-45"
                    }`}
                    style={{ animationDelay: "500ms" }}
                  />
                </div>
              </div>

              <h1 className="mt-1.5 truncate font-display text-base font-extrabold text-white sm:text-lg md:text-xl">
                {currentTrack
                  ? currentTrack.isSpot
                    ? `📢 ${currentTrack.title}`
                    : currentTrack.isProgram
                      ? `🎙️ ${currentTrack.title}`
                      : currentTrack.title
                  : "Radio Mi Publiciudad · Música y Comunidad"}
              </h1>

              <p className="mt-0.5 truncate text-xs text-navy-foreground/75 md:text-sm">
                {isRadioPlaying
                  ? `Sonando ahora · Pista ${trackIndex + 1} de ${activeQueue.length}`
                  : "Toca Play para escuchar música local, programas y avisos de tu zona"}
              </p>
            </div>
          </div>

          <div className="flex items-center justify-between gap-2.5 border-t border-white/10 pt-3 sm:justify-end sm:border-t-0 sm:pt-0">
            {activeQueue.length > 1 ? (
              <button
                type="button"
                onClick={handleManualNextTrack}
                aria-label={`Siguiente pista (${skipsRemaining} saltos disponibles)`}
                className={`inline-flex h-11 items-center gap-2 rounded-full border px-4 text-xs font-bold cursor-pointer transition-colors active:scale-95 ${
                  skipsRemaining > 0
                    ? "border-white/20 bg-white/10 text-white hover:bg-white/20"
                    : "border-white/10 bg-white/5 text-white/40"
                }`}
              >
                <SkipForward className="h-4 w-4" />
                <span>Siguiente ({skipsRemaining})</span>
              </button>
            ) : null}

            <a
              href={RADIO_SPONSOR_WHATSAPP_URL}
              target="_blank"
              rel="noreferrer"
              className="inline-flex h-11 items-center gap-1.5 whitespace-nowrap rounded-full bg-reward px-4 text-xs font-extrabold text-reward-foreground shadow-sm transition-transform active:scale-95 hover:opacity-95"
            >
              <Volume2 className="h-4 w-4" />
              <span>Anúnciate en Radio</span>
            </a>
          </div>
        </div>
      </div>
    </section>
  );
}

interface BottomAppDockProps {
  activeTab: MobileTabId;
  onSelectTab: (tab: MobileTabId) => void;
}

const MOBILE_TABS: readonly { id: MobileTabId; label: string; Icon: typeof Home }[] = [
  { id: "inicio", label: "Inicio", Icon: Home },
  { id: "explorar", label: "Explorar", Icon: Search },
  { id: "jugar", label: "Jugar", Icon: Gamepad2 },
  { id: "radio", label: "Radio", Icon: Radio },
];

export function BottomAppDock({ activeTab, onSelectTab }: BottomAppDockProps) {
  return (
    <nav
      aria-label="Barra de navegación móvil"
      className="fixed inset-x-0 bottom-0 z-40 grid grid-cols-4 border-t border-border bg-card/95 px-2 pt-1.5 backdrop-blur-md safe-pb md:hidden"
    >
      {MOBILE_TABS.map(({ id, label, Icon }) => {
        const isActive = activeTab === id;
        return (
          <button
            key={id}
            type="button"
            onClick={() => onSelectTab(id)}
            aria-current={isActive ? "page" : undefined}
            className={`flex flex-col items-center justify-center gap-0.5 rounded-xl py-1.5 text-[11px] font-semibold cursor-pointer transition-colors ${
              isActive ? "text-primary" : "text-muted-foreground hover:text-foreground"
            }`}
          >
            <span
              className={`flex h-7 w-12 items-center justify-center rounded-full transition-colors ${
                isActive ? "bg-brand-soft text-primary" : "bg-transparent"
              }`}
            >
              <Icon className="h-4 w-4" />
            </span>
            <span>{label}</span>
          </button>
        );
      })}
    </nav>
  );
}
