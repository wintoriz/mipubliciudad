import { useCallback, useEffect, useRef, useState } from "react";
import { Download, Gamepad2, Home, Pause, Play, Radio, Search, SkipForward, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { B2B_WHATSAPP_URL, RADIO_SPONSOR_WHATSAPP_URL } from "@/data/directory";
import { RADIO_PLAYLIST, RADIO_SHEET_CSV_URL, RADIO_STREAM_URL, type RadioTrack } from "@/config";

export type MobileTabId = "inicio" | "explorar" | "jugar" | "radio";

const INSTALL_BANNER_KEY = "mi_publiciudad_pwa_banner_dismissed_v1";

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
}

function shuffleTracks(tracks: RadioTrack[]): RadioTrack[] {
  const copy = [...tracks];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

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

interface TopNavigationProps {
  onNavigateSection: (sectionId: string) => void;
}

export function TopNavigation({ onNavigateSection }: TopNavigationProps) {
  const [bannerDismissed, setBannerDismissed] = useState(false);
  const [isStandalone, setIsStandalone] = useState(false);
  const [isIos, setIsIos] = useState(false);
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(null);

  useEffect(() => {
    try {
      if (window.localStorage.getItem(INSTALL_BANNER_KEY) === "1") {
        setBannerDismissed(true);
      }
    } catch {
      // Ignore storage read errors
    }

    const standalone =
      window.matchMedia("(display-mode: standalone)").matches ||
      (window.navigator as Navigator & { standalone?: boolean }).standalone === true;
    setIsStandalone(standalone);

    const iosDevice = /iphone|ipad|ipod/i.test(window.navigator.userAgent);
    setIsIos(iosDevice);

    const handleBeforeInstallPrompt = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e as BeforeInstallPromptEvent);
    };

    const handleAppInstalled = () => {
      setIsStandalone(true);
      setDeferredPrompt(null);
    };

    window.addEventListener("beforeinstallprompt", handleBeforeInstallPrompt);
    window.addEventListener("appinstalled", handleAppInstalled);

    return () => {
      window.removeEventListener("beforeinstallprompt", handleBeforeInstallPrompt);
      window.removeEventListener("appinstalled", handleAppInstalled);
    };
  }, []);

  const dismissBanner = () => {
    setBannerDismissed(true);
    try {
      window.localStorage.setItem(INSTALL_BANNER_KEY, "1");
    } catch {
      // Ignore storage write errors
    }
  };

  const handleInstallClick = async () => {
    if (!deferredPrompt) return;
    await deferredPrompt.prompt();
    const { outcome } = await deferredPrompt.userChoice;
    if (outcome === "accepted") {
      setIsStandalone(true);
    }
    setDeferredPrompt(null);
  };

  const showInstallBanner = !isStandalone && !bannerDismissed && (Boolean(deferredPrompt) || isIos);

  return (
    <header className="sticky top-0 z-30 border-b border-navy-muted/60 bg-navy/95 text-navy-foreground backdrop-blur-md">
      {showInstallBanner ? (
        <div className="flex items-center justify-between gap-2 border-b border-navy-muted/80 bg-navy-muted/90 px-3 py-2 text-xs text-navy-foreground">
          {deferredPrompt ? (
            <div className="flex flex-1 items-center justify-between gap-2">
              <p className="leading-snug font-medium">
                📲 Instala la App para escuchar la radio y ganar cupones
              </p>
              <button
                type="button"
                onClick={() => void handleInstallClick()}
                className="inline-flex shrink-0 items-center gap-1 rounded-full bg-reward px-3 py-1 text-[11px] font-bold text-navy shadow-xs cursor-pointer transition-transform active:scale-95"
              >
                <Download className="h-3 w-3" />
                Instalar App
              </button>
            </div>
          ) : (
            <p className="leading-snug font-medium">
              📲 Para instalar en iPhone: toca <strong>Compartir</strong> y luego{" "}
              <strong>Agregar a inicio</strong>
            </p>
          )}
          <button
            type="button"
            onClick={dismissBanner}
            aria-label="Cerrar aviso de instalación"
            className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-navy-foreground/75 cursor-pointer hover:bg-navy hover:text-navy-foreground"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      ) : null}

      <div className="mx-auto flex h-14 max-w-6xl items-center justify-between gap-3 px-4 md:h-16 md:px-6">
        <a
          href="#inicio"
          onClick={(e) => {
            e.preventDefault();
            onNavigateSection("inicio");
          }}
          className="flex items-center gap-2.5"
        >
          <img
            src="/icon-192.png"
            alt="Logo Mi Publiciudad"
            className="h-8 w-8 rounded-xl shadow-xs md:h-9 md:w-9"
          />
          <div className="leading-tight">
            <span className="font-display text-base font-extrabold tracking-tight text-navy-foreground md:text-lg">
              Mi Publiciudad
            </span>
            <span className="block text-[10px] font-medium text-navy-foreground/65">
              Cholula · Puebla
            </span>
          </div>
        </a>

        <nav aria-label="Navegación principal" className="hidden items-center gap-6 md:flex">
          <button
            type="button"
            onClick={() => onNavigateSection("directorio")}
            className="text-sm font-medium text-navy-foreground/85 cursor-pointer transition-colors hover:text-reward"
          >
            Directorio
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
            Radio Local
          </button>
        </nav>

        <Button
          variant="reward"
          size="sm"
          className="h-9 rounded-full px-3.5 text-xs md:h-10 md:px-5 md:text-sm"
          asChild
        >
          <a href={B2B_WHATSAPP_URL} target="_blank" rel="noreferrer">
            Anuncia tu Negocio
          </a>
        </Button>
      </div>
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

  const [trackIndex, setTrackIndex] = useState(0);

  const fallbackPlaylist: RadioTrack[] =
    RADIO_PLAYLIST.length > 0
      ? RADIO_PLAYLIST
      : RADIO_STREAM_URL
        ? [{ src: RADIO_STREAM_URL, title: "Radio Mi Publiciudad" }]
        : [];

  const [playlist, setPlaylist] = useState<RadioTrack[]>(() => shuffleTracks(fallbackPlaylist));

  const playlistRef = useRef<RadioTrack[]>(playlist);
  const trackIndexRef = useRef<number>(trackIndex);
  const isPlayingRef = useRef<boolean>(isRadioPlaying);

  playlistRef.current = playlist;
  trackIndexRef.current = trackIndex;
  isPlayingRef.current = isRadioPlaying;

  const getDeckAudio = (deck: "A" | "B") =>
    deck === "A" ? audioARef.current : audioBRef.current;

  const syncDecks = useCallback((list: RadioTrack[], idx: number, activeDeck: "A" | "B") => {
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

    fetch(RADIO_SHEET_CSV_URL)
      .then((res) => (res.ok ? res.text() : Promise.reject(new Error("CSV fetch failed"))))
      .then((csvText) => {
        if (cancelled) return;
        const sheetTracks = parseRadioCsv(csvText);
        if (sheetTracks.length > 0) {
          const shuffled = shuffleTracks(sheetTracks);
          playlistRef.current = shuffled;
          setPlaylist(shuffled);
          if (!isPlayingRef.current) {
            trackIndexRef.current = 0;
            setTrackIndex(0);
            syncDecks(shuffled, 0, activeDeckRef.current);
          }
        }
      })
      .catch(() => {
        // Mantiene fallbackPlaylist si falla la red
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

  useEffect(() => {
    const primary = getDeckAudio(activeDeckRef.current);
    const standby = getDeckAudio(activeDeckRef.current === "A" ? "B" : "A");
    if (!primary) return;

    if (standby) {
      standby.pause();
    }

    if (!isRadioPlaying) {
      primary.pause();
      if ("mediaSession" in navigator) {
        navigator.mediaSession.playbackState = "paused";
      }
      return;
    }

    const activeTrack = playlistRef.current[trackIndexRef.current];
    if (!activeTrack?.src) {
      onToggleRadio();
      return;
    }

    if (!primary.src || !primary.src.endsWith(encodeURI(activeTrack.src))) {
      primary.src = activeTrack.src;
      primary.load();
    }

    if ("mediaSession" in navigator) {
      navigator.mediaSession.playbackState = "playing";
    }

    void primary.play().catch(() => {
      onToggleRadio();
    });
  }, [isRadioPlaying, onToggleRadio]);

  useEffect(() => {
    if (typeof navigator === "undefined" || !("mediaSession" in navigator) || !currentTrack) {
      return;
    }

    navigator.mediaSession.metadata = new MediaMetadata({
      title: currentTrack.title,
      artist: currentTrack.artist || "Radio Mi Publiciudad",
      album: "Cholula · Puebla",
      artwork: [
        { src: "/icon-192.png", sizes: "192x192", type: "image/png" },
        { src: "/icon-512.png", sizes: "512x512", type: "image/png" },
      ],
    });

    navigator.mediaSession.setActionHandler("play", () => {
      if (!isPlayingRef.current) onToggleRadio();
    });
    navigator.mediaSession.setActionHandler("pause", () => {
      if (isPlayingRef.current) onToggleRadio();
    });
    navigator.mediaSession.setActionHandler("nexttrack", () => {
      switchToNextDeck(true);
    });
  }, [currentTrack, onToggleRadio, switchToNextDeck]);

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
          className={`pointer-events-auto border-t border-navy-muted bg-navy text-navy-foreground transition-all md:rounded-2xl md:border app-dock-shadow ${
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
          <div className="flex items-center gap-2.5 px-3 py-2 md:gap-3 md:px-4 md:py-3">
            <button
              type="button"
              onClick={onToggleRadio}
              aria-label={isRadioPlaying ? "Pausar Radio Mi Publiciudad" : "Reproducir Radio Mi Publiciudad"}
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-primary text-primary-foreground shadow-md cursor-pointer transition-transform active:scale-95 hover:bg-primary/90 md:h-10 md:w-10"
            >
              {isRadioPlaying ? (
                <Pause className="h-4 w-4 fill-current" />
              ) : (
                <Play className="h-4 w-4 translate-x-0.5 fill-current" />
              )}
            </button>

            {playlist.length > 1 && (
              <button
                type="button"
                onClick={handleNextTrack}
                aria-label="Siguiente pista"
                title="Siguiente pista"
                className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-navy-foreground/20 text-navy-foreground/85 cursor-pointer transition-colors hover:bg-navy-muted hover:text-reward"
              >
                <SkipForward className="h-3.5 w-3.5" />
              </button>
            )}

            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-1.5">
                <span className="inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded-full bg-reward/20 px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-wide text-reward md:px-2 md:text-[10px]">
                  <span className="h-1.5 w-1.5 rounded-full bg-reward animate-pulse" />
                  En Vivo
                </span>
                <span className="truncate text-xs font-semibold text-navy-foreground/95">
                  Radio Mi Publiciudad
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
              <div className="mt-0.5 flex items-center justify-between gap-2">
                <p className="truncate text-[11px] text-navy-foreground/75">
                  {currentTrack
                    ? `🎵 ${currentTrack.title} (${trackIndex + 1}/${playlist.length})`
                    : "Entrevistas con Emprendedores de Cholula"}
                </p>
                <a
                  href={RADIO_SPONSOR_WHATSAPP_URL}
                  target="_blank"
                  rel="noreferrer"
                  className="shrink-0 whitespace-nowrap text-[10px] font-semibold text-reward underline-offset-2 hover:underline md:hidden"
                >
                  Patrocina este espacio
                </a>
              </div>
            </div>

            <a
              href={RADIO_SPONSOR_WHATSAPP_URL}
              target="_blank"
              rel="noreferrer"
              className="hidden shrink-0 whitespace-nowrap rounded-full border border-navy-foreground/20 px-3 py-1.5 text-xs font-medium text-reward transition-colors hover:bg-navy-muted md:inline-flex"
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
