import { useState } from "react";
import { Dices, MapPin, MessageCircle, Trophy } from "lucide-react";
import { BottomSheetModal } from "@/components/BottomSheetModal";
import { Button } from "@/components/ui/button";
import { B2B_WHATSAPP_NUMBER, MONEYPOLY_STOPS } from "@/data/directory";

interface MoneypolySheetProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function MoneypolySheet({ open, onOpenChange }: MoneypolySheetProps) {
  const [activeStopIndex, setActiveStopIndex] = useState(0);
  const [lastRoll, setLastRoll] = useState<number | null>(null);

  const currentStop = MONEYPOLY_STOPS[activeStopIndex] ?? MONEYPOLY_STOPS[0];

  const rollDice = () => {
    const roll = Math.floor(Math.random() * 6) + 1;
    setLastRoll(roll);
    setActiveStopIndex((prev) => (prev + roll) % MONEYPOLY_STOPS.length);
  };

  const claimUrl = currentStop
    ? `https://wa.me/${B2B_WHATSAPP_NUMBER}?text=${encodeURIComponent(
        `¡Hola! Estoy probando Moneypoly Local en Mi Publiciudad y caí en "${currentStop.name}" (${currentStop.reward}). Quiero mi pase de jugador.`,
      )}`
    : `https://wa.me/${B2B_WHATSAPP_NUMBER}`;

  return (
    <BottomSheetModal
      open={open}
      onOpenChange={onOpenChange}
      title="Moneypoly Local — Tablero Cholula"
      description="Recorre negocios reales de San Pedro Cholula y desbloquea cupones."
    >
      <div className="space-y-4 p-5 pb-8 safe-pb">
        <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3">
          {MONEYPOLY_STOPS.map((stop, index) => {
            const isCurrent = index === activeStopIndex;
            return (
              <button
                key={stop.id}
                type="button"
                onClick={() => setActiveStopIndex(index)}
                className={`flex flex-col items-start rounded-2xl border p-3 text-left cursor-pointer transition-all ${
                  isCurrent
                    ? "border-primary bg-brand-soft shadow-sm ring-2 ring-primary/25"
                    : "border-border bg-surface-subtle hover:bg-accent/60"
                }`}
              >
                <span className="text-[11px] font-semibold text-primary">{stop.zone}</span>
                <span className="mt-0.5 font-display text-sm font-bold text-foreground">
                  {stop.name}
                </span>
                <span className="mt-1.5 text-[11px] text-muted-foreground">{stop.reward}</span>
              </button>
            );
          })}
        </div>

        {currentStop ? (
          <div className="rounded-2xl bg-navy p-4 text-navy-foreground">
            <div className="flex items-center justify-between gap-2 text-xs text-navy-foreground/75">
              <span className="inline-flex items-center gap-1">
                <MapPin className="h-3.5 w-3.5 text-reward" />
                Casilla actual · {currentStop.zone}
              </span>
              {lastRoll !== null ? (
                <span className="rounded-full bg-navy-muted px-2.5 py-0.5 font-semibold text-reward">
                  Dado: {lastRoll}
                </span>
              ) : null}
            </div>
            <p className="mt-1.5 font-display text-lg font-bold">{currentStop.name}</p>
            <p className="mt-1 flex items-center gap-1.5 text-sm text-reward">
              <Trophy className="h-4 w-4 shrink-0" />
              Recompensa desbloqueable: {currentStop.reward}
            </p>
          </div>
        ) : null}

        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
          <Button variant="reward" size="lg" onClick={rollDice} className="h-12 rounded-xl text-sm">
            <Dices className="h-4 w-4" />
            Tirar dado de prueba
          </Button>
          <Button variant="whatsapp" size="lg" className="h-12 rounded-xl text-sm" asChild>
            <a href={claimUrl} target="_blank" rel="noreferrer">
              <MessageCircle className="h-4 w-4" />
              Unirme por WhatsApp
            </a>
          </Button>
        </div>
      </div>
    </BottomSheetModal>
  );
}