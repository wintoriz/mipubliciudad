import { useEffect, useState } from "react";
import { Gift, MessageCircle, Sparkles } from "lucide-react";
import { BottomSheetModal } from "@/components/BottomSheetModal";
import { Button } from "@/components/ui/button";
import { buildPrizeWhatsAppUrl, WHEEL_PRIZES, type WheelPrize } from "@/data/directory";

const STORAGE_KEY = "mi_publiciudad_wheel_prize_v1";

interface RewardWheelSheetProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

function polarToCartesian(cx: number, cy: number, r: number, angleDeg: number) {
  const rad = ((angleDeg - 90) * Math.PI) / 180;
  return { x: cx + r * Math.cos(rad), y: cy + r * Math.sin(rad) };
}

function wedgePath(cx: number, cy: number, r: number, startAngle: number, endAngle: number) {
  const start = polarToCartesian(cx, cy, r, endAngle);
  const end = polarToCartesian(cx, cy, r, startAngle);
  const largeArc = endAngle - startAngle <= 180 ? "0" : "1";
  return `M ${cx} ${cy} L ${start.x} ${start.y} A ${r} ${r} 0 ${largeArc} 0 ${end.x} ${end.y} Z`;
}

export function RewardWheelSheet({ open, onOpenChange }: RewardWheelSheetProps) {
  const [rotation, setRotation] = useState(0);
  const [isSpinning, setIsSpinning] = useState(false);
  const [wonPrize, setWonPrize] = useState<WheelPrize | null>(null);

  useEffect(() => {
    try {
      const savedId = window.localStorage.getItem(STORAGE_KEY);
      if (savedId) {
        const found = WHEEL_PRIZES.find((p) => p.id === savedId);
        if (found) setWonPrize(found);
      }
    } catch {
      // Ignore storage access restrictions
    }
  }, []);

  const sliceAngle = 360 / WHEEL_PRIZES.length;

  const handleSpin = () => {
    if (isSpinning || wonPrize) return;
    const winningIndex = Math.floor(Math.random() * WHEEL_PRIZES.length);
    const selected = WHEEL_PRIZES[winningIndex];
    if (!selected) return;

    const centerAngle = winningIndex * sliceAngle + sliceAngle / 2;
    const targetRotation = 360 * 5 + (360 - centerAngle);

    setIsSpinning(true);
    setRotation(targetRotation);

    window.setTimeout(() => {
      setIsSpinning(false);
      setWonPrize(selected);
      try {
        window.localStorage.setItem(STORAGE_KEY, selected.id);
      } catch {
        // Ignore storage write failure
      }
    }, 4200);
  };

  return (
    <BottomSheetModal
      open={open}
      onOpenChange={onOpenChange}
      title="Ruleta de Recompensas"
      description="Gira una vez y gana cupones reales en comercios de Cholula y Puebla."
    >
      <div className="flex flex-col items-center gap-5 p-5 pb-8 safe-pb">
        <div className="relative flex items-center justify-center pt-3">
          <div
            aria-hidden="true"
            className="absolute top-0 z-20 h-0 w-0 border-x-[12px] border-t-[22px] border-x-transparent border-t-reward drop-shadow-md"
          />

          <div className="relative h-64 w-64 sm:h-72 sm:w-72 rounded-full p-2 bg-navy shadow-xl">
            <svg
              viewBox="0 0 240 240"
              className="h-full w-full"
              style={{
                transform: `rotate(${rotation}deg)`,
                transition: isSpinning ? "transform 4.2s cubic-bezier(0.15, 0.85, 0.2, 1)" : "none",
              }}
              role="img"
              aria-label="Ruleta de descuentos locales"
            >
              {WHEEL_PRIZES.map((prize, idx) => {
                const start = idx * sliceAngle;
                const end = start + sliceAngle;
                const mid = start + sliceAngle / 2;
                const labelPos = polarToCartesian(120, 120, 74, mid);
                return (
                  <g key={prize.id}>
                    <path
                      d={wedgePath(120, 120, 114, start, end)}
                      fill={prize.fill}
                      stroke="#FFFFFF"
                      strokeWidth="2"
                    />
                    <text
                      x={labelPos.x}
                      y={labelPos.y}
                      fill={prize.textFill}
                      fontSize="9.5"
                      fontWeight="700"
                      textAnchor="middle"
                      dominantBaseline="middle"
                      transform={`rotate(${mid}, ${labelPos.x}, ${labelPos.y})`}
                    >
                      {prize.shortLabel}
                    </text>
                  </g>
                );
              })}
              <circle cx="120" cy="120" r="22" fill="#FFFFFF" stroke="#0F172A" strokeWidth="4" />
            </svg>
            <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
              <Gift className="h-5 w-5 text-navy" />
            </div>
          </div>
        </div>

        {wonPrize ? (
          <div className="w-full space-y-3 rounded-2xl border border-reward/40 bg-reward-soft p-4 text-center">
            <div className="inline-flex items-center gap-1.5 rounded-full bg-reward px-3 py-1 text-xs font-bold text-reward-foreground">
              <Sparkles className="h-3.5 w-3.5" />
              ¡Felicidades, ganaste!
            </div>
            <div>
              <p className="font-display text-xl font-extrabold text-foreground">
                {wonPrize.label}
              </p>
              <p className="mt-0.5 text-xs text-muted-foreground">
                Válido en <span className="font-semibold text-foreground">{wonPrize.partner}</span>{" "}
                · Código:{" "}
                <span className="font-mono font-bold text-primary">{wonPrize.code}</span>
              </p>
            </div>
            <Button variant="whatsapp" size="lg" className="h-12 w-full rounded-xl text-sm" asChild>
              <a href={buildPrizeWhatsAppUrl(wonPrize)} target="_blank" rel="noreferrer">
                <MessageCircle className="h-4 w-4" />
                Reclamar premio por WhatsApp
              </a>
            </Button>
          </div>
        ) : (
          <div className="w-full space-y-2.5 text-center">
            <Button
              variant="reward"
              size="lg"
              onClick={handleSpin}
              disabled={isSpinning}
              className="h-12 w-full rounded-xl text-base"
            >
              {isSpinning ? "Girando tu suerte..." : "¡Girar la Ruleta!"}
            </Button>
            <p className="text-xs text-muted-foreground">
              1 giro gratis por usuario · Canje inmediato vía WhatsApp.
            </p>
          </div>
        )}
      </div>
    </BottomSheetModal>
  );
}