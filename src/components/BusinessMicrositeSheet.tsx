import { useEffect, useState } from "react";
import { Clock, ExternalLink, MapPin, MessageCircle, Star, Tag } from "lucide-react";
import { BottomSheetModal } from "@/components/BottomSheetModal";
import { Button } from "@/components/ui/button";
import { buildBusinessWhatsAppUrl, type LocalBusiness } from "@/data/directory";

interface BusinessMicrositeSheetProps {
  business: LocalBusiness | null;
  onClose: () => void;
}

export function BusinessMicrositeSheet({ business, onClose }: BusinessMicrositeSheetProps) {
  const [photoIndex, setPhotoIndex] = useState(0);

  useEffect(() => {
    setPhotoIndex(0);
  }, [business?.id]);

  if (!business) {
    return null;
  }

  const activePhoto = business.gallery[photoIndex] ?? {
    src: business.coverImage,
    caption: business.name,
  };
  const whatsappUrl = buildBusinessWhatsAppUrl(business);
  const mapsUrl = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(business.address)}`;

  return (
    <BottomSheetModal
      open={Boolean(business)}
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
      title={business.name}
      description={`${business.category}${business.neighborhood ? ` · ${business.neighborhood}` : ""}`}
    >
      <div className="space-y-4 p-5 pb-28 md:pb-6">
        <div className="space-y-2.5">
          <div className="relative aspect-[16/10] w-full overflow-hidden rounded-2xl bg-muted">
            <img
              src={activePhoto.src}
              alt={activePhoto.caption}
              className="h-full w-full object-cover"
            />
            <span className="absolute left-3 top-3 inline-flex items-center gap-1 rounded-full bg-navy/85 px-2.5 py-1 text-xs font-semibold text-navy-foreground backdrop-blur-xs">
              <Star className="h-3.5 w-3.5 fill-reward text-reward" />
              {business.rating.toFixed(1)}
              {business.reviews > 0 ? ` (${business.reviews})` : ""}
            </span>
          </div>
          <p className="text-xs text-muted-foreground">{activePhoto.caption}</p>

          <div className="flex gap-2 overflow-x-auto no-scrollbar pb-1">
            {business.gallery.map((photo, idx) => (
              <button
                key={photo.caption}
                type="button"
                onClick={() => setPhotoIndex(idx)}
                aria-label={`Ver foto ${idx + 1}: ${photo.caption}`}
                className={`relative h-16 w-24 shrink-0 overflow-hidden rounded-xl border-2 cursor-pointer transition-all ${
                  idx === photoIndex
                    ? "border-primary ring-2 ring-primary/25"
                    : "border-transparent opacity-75 hover:opacity-100"
                }`}
              >
                <img src={photo.src} alt={photo.caption} className="h-full w-full object-cover" />
              </button>
            ))}
          </div>
        </div>

        <div className="flex items-center gap-2.5 rounded-2xl bg-reward-soft px-3.5 py-3 text-reward-foreground">
          <Tag className="h-4 w-4 shrink-0 text-reward" />
          <div className="text-sm">
            <span className="font-semibold">Promoción activa:</span> {business.promoTag}
          </div>
        </div>

        <p className="text-sm leading-relaxed text-foreground/90">{business.description}</p>

        <div className="grid gap-3 rounded-2xl bg-surface-subtle p-4 text-sm">
          <div className="flex items-start gap-2.5">
            <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
            <div>
              <p className="font-semibold text-foreground">Dirección</p>
              <p className="text-muted-foreground">{business.address}</p>
            </div>
          </div>
          <div className="flex items-start gap-2.5">
            <Clock className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
            <div>
              <p className="font-semibold text-foreground">Horario</p>
              <p className="text-muted-foreground">{business.hours}</p>
            </div>
          </div>
        </div>

        <div className="overflow-hidden rounded-2xl border border-border bg-brand-soft/60">
          <div className="relative flex h-32 flex-col items-center justify-center gap-1.5 bg-[radial-gradient(circle_at_center,var(--color-primary)_1px,transparent_1px)] bg-[length:18px_18px] p-4 text-center">
            <div className="flex h-10 w-10 items-center justify-center rounded-full bg-primary text-primary-foreground shadow-md">
              <MapPin className="h-5 w-5" />
            </div>
            <p className="rounded-full bg-card/95 px-3 py-1 text-xs font-semibold text-foreground shadow-xs">
              {business.neighborhood
                ? `San Pedro Cholula · ${business.neighborhood}`
                : "Cholula y Puebla"}
            </p>
          </div>
          <div className="flex items-center justify-between border-t border-border bg-card px-4 py-2.5 text-xs">
            <span className="text-muted-foreground">Mapa de ubicación local</span>
            <a
              href={mapsUrl}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1 font-semibold text-primary hover:underline"
            >
              Abrir en Maps
              <ExternalLink className="h-3.5 w-3.5" />
            </a>
          </div>
        </div>
      </div>

      <div className="sticky bottom-0 border-t border-border bg-card/95 px-5 py-3.5 backdrop-blur-md safe-pb">
        <Button variant="whatsapp" size="lg" className="h-12 w-full rounded-xl text-sm" asChild>
          <a href={whatsappUrl} target="_blank" rel="noreferrer">
            <MessageCircle className="h-4 w-4" />
            Pedir por WhatsApp
          </a>
        </Button>
      </div>
    </BottomSheetModal>
  );
}