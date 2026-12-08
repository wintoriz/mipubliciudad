import { useCallback, useEffect, useRef, useState } from "react";
import { Download, Gamepad2, Home, MoreVertical, Pause, Play, Radio, Search, Share, SkipForward, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { B2B_WHATSAPP_URL, RADIO_SPONSOR_WHATSAPP_URL } from "@/data/directory";
import {
  RADIO_PLAYLIST,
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

interface QueueItem extends RadioTrack {
  isSpot?: boolean;
}

const SONGS_PER_AD_BREAK = 3;
const AVG_TRACK_SECONDS = 185;
const RADIO_WAS_PLAYING_KEY = "mi_publiciudad_radio_active_v1";

function parseRadioCsv(csvText: string): RadioTrack[] {
  const lines = csvText
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean);

  if (lines.length <= 1) return [];

  const tracks: RadioTrack[] = [];

  for (let i = 1; i < lines.length; i++) {
    const cols = lines[i]
      .split(/,(?=(?:(?:[^"]*"){2})*[^"]*$)/)
      .map((cell) => cell.replace(/^"|"$/g, "").trim());

    const title = cols[1];
    const artist = cols[2];
    const url = cols[4];

    if (title && url) {
      tracks.push({
        src: url,
        title,
        artist: artist || "Radio Mi Publiciudad",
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

function buildBroadcastQueue(songs: RadioTrack[], spots: QueueItem[]): QueueItem[] {
  if (spots.length === 0) {
    return songs.map((song) => ({ ...song, isSpot: false }));
  }

  const queue: QueueItem[] = [];
  let spotCursor = 0;

  songs.forEach((song, index) => {
    queue.push({ ...song, isSpot: false });
    if ((index + 1) % SONGS_PER_AD_BREAK === 0) {
      const spot = spots[spotCursor % spots.length];
      queue.push(spot);
      spotCursor += 1;
    }
  });

  return queue;
}

function getLiveBroadcastPosition(queueLength: number): { index: number; offsetSeconds: number } {
  if (queueLength <= 0) return { index: 0, offsetSeconds: 0 };

  const now = new Date();
  const secondsSinceMidnight =
    now.getHours() * 3600 + now.getMinutes() * 60 + now.getSeconds();

  const totalCycleSeconds = queueLength * AVG_TRACK_SECONDS;
  const cyclePosition = secondsSinceMidnight % totalCycleSeconds;

  const index = Math.floor(cyclePosition / AVG_TRACK_SECONDS) % queueLength;
  const offsetSeconds = cyclePosition % AVG_TRACK_SECONDS;

  return { index, offsetSeconds };
}

interface TopNavigationProps {
  onNavigateSection: (sectionId: string) => void;
}

export function TopNavigation({ onNavigateSection }: TopNavigationProps) {
  const [isStandalone, setIsStandalone] = useState(false);
  const [isIos, setIsIos] = useState(false);
  const [showInstallHelp, setShowInstallHelp] = useState(false);
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(null);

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
            className="h-9 w-9 shrink-0 rounded-xl shadow-xs"
          />
          <div className="min-w-0 leading-tight">
            <span className="block truncate font-display text-sm font-extrabold tracking-tight text-navy-foreground sm:text-base md:text-lg">
              Mi Publiciudad
            </span>
            <span className="block truncate text-[10px] font-medium text-reward/90">
              Comunidad de Negocios · Puebla y Tlaxcala
            </span>
          </div>
        </a>

        <nav aria-label="Navegación principal" className="hidden items-center gap-6 md:flex">
          <button
            type="button"
            onClick={() => onNavigateSection("directorio")}
            className="text-sm font-medium text-navy-foreground/85 cursor-pointer transition-colors hover:text-reward"
          >
            Comunidad Local
          </button>
          <button
            type="button"
            onClick={() => onNavigateSection("juega-y-gana")}
            className="text-sm font-medium text-navy-foreground/85 cursor-pointer transition-colors hover:text-reward"
          >
            Juega y Gana
          </button>
          <button
            type="button"
            onClick={() => onNavigateSection("radio-local")}
            className="text-sm font-medium text-navy-foreground/85 cursor-pointer transition-colors hover:text-reward"
          >
            Radio en Vivo
          </button>
        </nav>

        <div className="flex shrink-0 items-center gap-2">
          {!isStandalone ? (
            <button
              type="button"
              onClick={() => void handleInstallClick()}
              className="inline-flex h-10 items-center gap-1.5 rounded-full bg-emerald-500 px-3.5 text-xs font-extrabold text-white shadow-md cursor-pointer transition-transform active:scale-95 hover:bg-emerald-400 md:px-4 md:text-sm"
            >
              <Download className="h-4 w-4 shrink-0" />
              <span>Descargar App</span>
            </button>
          ) : null}

          <Button
            variant="reward"
            size="sm"
            className="h-10 rounded-full px-3.5 text-xs font-bold md:px-5 md:text-sm"
            asChild
          >
            <a href={B2B_WHATSAPP_URL} target="_blank" rel="noreferrer">
              {!isStandalone ? "Únete" : "Súmate a la Red"}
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

interface BottomAppDockProps {
  activeTab: MobileTabId;
  onSelectTab: (tab: MobileTabId) => void;
  isRadioPlaying: boolean;
  onToggleRadio: () => void;
  radioHighlighted: boolean;
}

const MOBILE_TABS: readonly { id: MobileTabId; label: string; Icon: typeof Home }[] = [
  { id: "inicio", label: "Inicio", Icon: Home },
  { id: "explorar", label: "Explorar", Icon: Search },
  { id: "jugar", label: "Jugar", Icon: Gamepad2 },
  { id: "radio", label: "Radio", Icon: Radio },
];

export function BottomAppDock({
  activeTab,
  onSelectTab,
  isRadioPlaying,
  onToggleRadio,
  radioHighlighted,
}: BottomAppDockProps) {
  const audioARef = useRef<HTMLAudioElement | null>(null);
  const audioBRef = useRef<HTMLAudioElement | null>(null);
  const activeDeckRef = useRef<"A" | "B">("A");
  const isTransitioningRef = useRef<boolean>(false);
  const pendingSeekRef = useRef<number | null>(null);

  const fallbackPlaylist: RadioTrack[] =
    RADIO_PLAYLIST.length > 0
      ? RADIO_PLAYLIST
      : RADIO_STREAM_URL
        ? [{ src: RADIO_STREAM_URL, title: "Radio Mi Publiciudad" }]
        : [];

  const [playlist, setPlaylist] = useState<QueueItem[]>(() =>
    buildBroadcastQueue(fallbackPlaylist, []),
  );
  const [trackIndex, setTrackIndex] = useState<number>(() =>
    getLiveBroadcastPosition(fallbackPlaylist.length).index,
  );

  const playlistRef = useRef<QueueItem[]>(playlist);
  const trackIndexRef = useRef<number>(trackIndex);
  const isPlayingRef = useRef<boolean>(isRadioPlaying);

  playlistRef.current = playlist;
  trackIndexRef.current = trackIndex;
  isPlayingRef.current = isRadioPlaying;

  const getDeckAudio = (deck: "A" | "B") =>
    deck === "A" ? audioARef.current : audioBRef.current;

  const syncDecks = useCallback((list: QueueItem[], idx: number, activeDeck: "A" | "B") => {
    if (list.length === 0) return;

    const current = list[idx % list.length];
    const next = list[(idx + 1) % list.length];

    const primary = getDeckAudio(activeDeck);
    const standby = getDeckAudio(activeDeck === "A" ? "B" : "A");

    if (primary && current?.src && !primary.src.endsWith(encodeURI(current.src))) {
      primary.src = current.src;
      primary.load();
    }

    if (standby && next?.src && list.length > 1 && !standby.src.endsWith(encodeURI(next.src))) {
      standby.src = next.src;
      standby.load();
    }
  }, []);

  useEffect(() => {
    syncDecks(playlist, trackIndex, activeDeckRef.current);
  }, [playlist, trackIndex, syncDecks]);

  useEffect(() => {
    if (!RADIO_SHEET_CSV_URL) return;

    let cancelled = false;

    const songsPromise = fetch(RADIO_SHEET_CSV_URL)
      .then((res) => (res.ok ? res.text() : ""))
      .then((csvText) => (csvText ? parseRadioCsv(csvText) : []))
      .catch(() => [] as RadioTrack[]);

    const spotsPromise = RADIO_SPOTS_CSV_URL
      ? fetch(RADIO_SPOTS_CSV_URL)
          .then((res) => (res.ok ? res.text() : ""))
          .then((csvText) => (csvText ? parseSpotsCsv(csvText) : []))
          .catch(() => [] as QueueItem[])
      : Promise.resolve([] as QueueItem[]);

    Promise.all([songsPromise, spotsPromise]).then(([sheetSongs, sheetSpots]) => {
      if (cancelled) return;
      const baseSongs = sheetSongs.length > 0 ? sheetSongs : fallbackPlaylist;
      const broadcastQueue = buildBroadcastQueue(baseSongs, sheetSpots);
      if (broadcastQueue.length > 0) {
        playlistRef.current = broadcastQueue;
        setPlaylist(broadcastQueue);
        if (!isPlayingRef.current) {
          const livePos = getLiveBroadcastPosition(broadcastQueue.length);
          trackIndexRef.current = livePos.index;
          pendingSeekRef.current = livePos.offsetSeconds;
          setTrackIndex(livePos.index);
          syncDecks(broadcastQueue, livePos.index, activeDeckRef.current);
        }
      }
    });

    return () => {
      cancelled = true;
    };
  }, [syncDecks]);

  const currentTrack = playlist[trackIndex];

  const switchToNextDeck = useCallback((shouldPlay: boolean) => {
    const list = playlistRef.current;
    if (list.length === 0 || isTransitioningRef.current) return;

    isTransitioningRef.current = true;
    pendingSeekRef.current = null;

    const currentDeck = activeDeckRef.current;
    const nextDeck: "A" | "B" = currentDeck === "A" ? "B" : "A";
    const currentAudio = getDeckAudio(currentDeck);
    const nextAudio = getDeckAudio(nextDeck);

    const nextIdx = (trackIndexRef.current + 1) % list.length;
    const nextTrack = list[nextIdx];
    const afterNextTrack = list[(nextIdx + 1) % list.length];

    if (currentAudio) {
      currentAudio.pause();
      currentAudio.currentTime = 0;
    }

    activeDeckRef.current = nextDeck;
    trackIndexRef.current = nextIdx;
    setTrackIndex(nextIdx);

    if (nextAudio && nextTrack?.src) {
      if (!nextAudio.src || !nextAudio.src.endsWith(encodeURI(nextTrack.src))) {
        nextAudio.src = nextTrack.src;
        nextAudio.load();
      }

      if (shouldPlay) {
        if ("mediaSession" in navigator) {
          navigator.mediaSession.playbackState = "playing";
        }
        void nextAudio
          .play()
          .catch(() => {
            window.setTimeout(() => {
              void nextAudio.play().catch(() => {});
            }, 150);
          })
          .finally(() => {
            isTransitioningRef.current = false;
          });
      } else {
        isTransitioningRef.current = false;
      }
    } else {
      isTransitioningRef.current = false;
    }

    if (currentAudio && afterNextTrack?.src && list.length > 1) {
      window.setTimeout(() => {
        currentAudio.src = afterNextTrack.src;
        currentAudio.load();
      }, 400);
    }
  }, []);

  const handleNextTrack = useCallback(() => {
    switchToNextDeck(isPlayingRef.current);
  }, [switchToNextDeck]);

  const syncToLiveClockAndPlay = useCallback(() => {
    const list = playlistRef.current;
    if (list.length === 0) return;

    const livePos = getLiveBroadcastPosition(list.length);
    const liveTrack = list[livePos.index];
    const primary = getDeckAudio(activeDeckRef.current);
    if (!primary || !liveTrack?.src) return;

    trackIndexRef.current = livePos.index;
    setTrackIndex(livePos.index);

    if (!primary.src || !primary.src.endsWith(encodeURI(liveTrack.src))) {
      primary.src = liveTrack.src;
      primary.load();
    }

    const applySeek = () => {
      if (
        !liveTrack.isSpot &&
        Number.isFinite(primary.duration) &&
        primary.duration > livePos.offsetSeconds + 8
      ) {
        primary.currentTime = livePos.offsetSeconds;
      }
    };

    if (primary.readyState >= 1) {
      applySeek();
    } else {
      primary.addEventListener("loadedmetadata", applySeek, { once: true });
    }

    if ("mediaSession" in navigator) {
      navigator.mediaSession.playbackState = "playing";
    }

    void primary.play().catch(() => {
      onToggleRadio();
    });
  }, [onToggleRadio]);

  useEffect(() => {
    const primary = getDeckAudio(activeDeckRef.current);
    const standby = getDeckAudio(activeDeckRef.current === "A" ? "B" : "A");
    if (!primary) return;

    if (standby) {
      standby.pause();
    }

    try {
      window.localStorage.setItem(RADIO_WAS_PLAYING_KEY, isRadioPlaying ? "1" : "0");
    } catch {
      // Ignore storage errors
    }

    if (!isRadioPlaying) {
      primary.pause();
      if ("mediaSession" in navigator) {
        navigator.mediaSession.playbackState = "paused";
      }
      return;
    }

    syncToLiveClockAndPlay();
  }, [isRadioPlaying, syncToLiveClockAndPlay]);

  useEffect(() => {
    const tryResumeOnReconnect = () => {
      let shouldBePlaying = isPlayingRef.current;
      try {
        if (window.localStorage.getItem(RADIO_WAS_PLAYING_KEY) === "1") {
          shouldBePlaying = true;
        }
      } catch {
        // Ignore storage errors
      }

      if (!shouldBePlaying) return;

      const primary = getDeckAudio(activeDeckRef.current);
      if (primary && primary.paused) {
        if (!isPlayingRef.current) {
          onToggleRadio();
        } else {
          syncToLiveClockAndPlay();
        }
      }
    };

    const handleVisibilityChange = () => {
      if (document.visibilityState === "visible") {
        tryResumeOnReconnect();
      }
    };

    document.addEventListener("visibilitychange", handleVisibilityChange);
    navigator.mediaDevices?.addEventListener?.("devicechange", tryResumeOnReconnect);

    return () => {
      document.removeEventListener("visibilitychange", handleVisibilityChange);
      navigator.mediaDevices?.removeEventListener?.("devicechange", tryResumeOnReconnect);
    };
  }, [onToggleRadio, syncToLiveClockAndPlay]);

  useEffect(() => {
    if (typeof navigator === "undefined" || !("mediaSession" in navigator) || !currentTrack) {
      return;
    }

    navigator.mediaSession.metadata = new MediaMetadata({
      title: currentTrack.isSpot ? `📢 ${currentTrack.title}` : currentTrack.title,
      artist: currentTrack.artist || "Radio Mi Publiciudad",
      album: "Comunidad de Negocios · Puebla y Tlaxcala",
      artwork: [
        { src: "/icon-192.png", sizes: "192x192", type: "image/png" },
        { src: "/icon-512.png", sizes: "512x512", type: "image/png" },
      ],
    });

    navigator.mediaSession.setActionHandler("play", () => {
      if (!isPlayingRef.current) {
        onToggleRadio();
      } else {
        syncToLiveClockAndPlay();
      }
    });
    navigator.mediaSession.setActionHandler("pause", () => {
      if (isPlayingRef.current) onToggleRadio();
    });
    navigator.mediaSession.setActionHandler("nexttrack", () => {
      switchToNextDeck(true);
    });
  }, [currentTrack, onToggleRadio, switchToNextDeck, syncToLiveClockAndPlay]);

  const handleTimeUpdate = (deck: "A" | "B") => {
    if (activeDeckRef.current !== deck || !isPlayingRef.current) return;
    const audio = getDeckAudio(deck);
    if (!audio || !Number.isFinite(audio.duration) || audio.duration <= 0) return;

    if (audio.duration - audio.currentTime <= 0.35) {
      switchToNextDeck(true);
    }
  };

  return (
    <div className="fixed inset-x-0 bottom-0 z-40 pointer-events-none">
      <div className="mx-auto flex w-full flex-col md:max-w-3xl md:px-4 md:pb-4">
        <div
          id="radio-local"
          className={`pointer-events-auto border-t-2 border-reward/40 bg-navy text-navy-foreground shadow-2xl transition-all md:rounded-2xl md:border app-dock-shadow ${
            radioHighlighted ? "ring-2 ring-reward" : ""
          }`}
        >
          <audio
            ref={audioARef}
            onTimeUpdate={() => handleTimeUpdate("A")}
            onEnded={() => {
              if (activeDeckRef.current === "A") switchToNextDeck(true);
            }}
            onError={() => {
              if (activeDeckRef.current === "A" && isPlayingRef.current) {
                switchToNextDeck(true);
              }
            }}
            preload="auto"
            playsInline
          />
          <audio
            ref={audioBRef}
            onTimeUpdate={() => handleTimeUpdate("B")}
            onEnded={() => {
              if (activeDeckRef.current === "B") switchToNextDeck(true);
            }}
            onError={() => {
              if (activeDeckRef.current === "B" && isPlayingRef.current) {
                switchToNextDeck(true);
              }
            }}
            preload="auto"
            playsInline
          />
          <div className="flex items-center gap-3 px-3.5 py-3 md:gap-4 md:px-5 md:py-3.5">
            <button
              type="button"
              onClick={onToggleRadio}
              aria-label={isRadioPlaying ? "Pausar Radio Mi Publiciudad" : "Reproducir Radio Mi Publiciudad"}
              className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-primary text-primary-foreground shadow-lg cursor-pointer transition-transform active:scale-95 hover:bg-primary/90"
            >
              {isRadioPlaying ? (
                <Pause className="h-5 w-5 fill-current" />
              ) : (
                <Play className="h-5 w-5 translate-x-0.5 fill-current" />
              )}
            </button>

            {playlist.length > 1 && (
              <button
                type="button"
                onClick={handleNextTrack}
                aria-label="Siguiente pista"
                title="Siguiente pista"
                className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-navy-foreground/25 bg-navy-muted/60 text-navy-foreground cursor-pointer transition-colors active:scale-95 hover:bg-navy-muted hover:text-reward"
              >
                <SkipForward className="h-4 w-4" />
              </button>
            )}

            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-1.5">
                <span className="inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded-full bg-reward/20 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-reward">
                  <span className="h-1.5 w-1.5 rounded-full bg-reward animate-pulse" />
                  {currentTrack?.isSpot ? "Spot Comercial" : "En Vivo"}
                </span>
                <span className="truncate text-xs font-bold text-navy-foreground/90">
                  {currentTrack?.isSpot ? currentTrack.artist : "Radio Mi Publiciudad"}
                </span>
                <div aria-hidden="true" className="ml-0.5 flex h-3.5 shrink-0 items-end gap-0.5">
                  <span
                    className={`w-0.5 rounded-full bg-reward transition-all ${
                      isRadioPlaying ? "h-full eq-bar" : "h-1.5 opacity-45"
                    }`}
                    style={{ animationDelay: "0ms" }}
                  />
                  <span
                    className={`w-0.5 rounded-full bg-primary transition-all ${
                      isRadioPlaying ? "h-full eq-bar" : "h-2.5 opacity-45"
                    }`}
                    style={{ animationDelay: "180ms" }}
                  />
                  <span
                    className={`w-0.5 rounded-full bg-reward transition-all ${
                      isRadioPlaying ? "h-full eq-bar" : "h-1.5 opacity-45"
                    }`}
                    style={{ animationDelay: "340ms" }}
                  />
                  <span
                    className={`w-0.5 rounded-full bg-primary transition-all ${
                      isRadioPlaying ? "h-full eq-bar" : "h-2 opacity-45"
                    }`}
                    style={{ animationDelay: "500ms" }}
                  />
                </div>
              </div>
              <div className="mt-1 flex items-center justify-between gap-2">
                <p className="truncate text-xs font-semibold text-white">
                  {currentTrack
                    ? currentTrack.isSpot
                      ? `📢 ${currentTrack.title}`
                      : `🎵 ${currentTrack.title} (${trackIndex + 1}/${playlist.length})`
                    : "Comunidad de Negocios · Puebla y Tlaxcala"}
                </p>
                <a
                  href={RADIO_SPONSOR_WHATSAPP_URL}
                  target="_blank"
                  rel="noreferrer"
                  className="shrink-0 whitespace-nowrap rounded-full bg-reward/15 px-2 py-0.5 text-[10px] font-bold text-reward hover:bg-reward/25 md:hidden"
                >
                  Patrocina
                </a>
              </div>
            </div>

            <a
              href={RADIO_SPONSOR_WHATSAPP_URL}
              target="_blank"
              rel="noreferrer"
              className="hidden shrink-0 whitespace-nowrap rounded-full border border-reward/40 bg-reward/10 px-3.5 py-2 text-xs font-bold text-reward transition-colors hover:bg-reward/20 md:inline-flex"
            >
              Patrocina este espacio
            </a>
          </div>
        </div>

        <nav
          aria-label="Barra de navegación móvil"
          className="pointer-events-auto grid grid-cols-4 border-t border-border bg-card/98 px-2 pt-1.5 backdrop-blur-md safe-pb md:hidden"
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
      </div>
    </div>
  );
}
