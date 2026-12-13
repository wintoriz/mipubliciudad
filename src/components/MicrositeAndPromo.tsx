import { ExternalLink, Globe, MapPin, MessageCircle, Sparkles, X } from "lucide-react";
import { B2B_INFO_WHATSAPP_URL } from "@/config";

export interface AllyMicrosite {
  slug: string;
  name: string;
  category: string;
  description: string;
  story: string;
  address: string;
  hours: string;
  whatsapp: string;
  promo: string;
  instagram: string;
  facebook: string;
  tiktok: string;
  web: string;
  bannerUrl: string;
  galleryUrls: string[];
}

export function JoinInvitationBanner() {
  return (
    <section aria-label="Únete a Mi Publiciudad" className="mx-auto max-w-6xl px-3 py-6 md:px-6">
      <div className="flex flex-col items-center justify-between gap-4 rounded-3xl bg-gradient-to-r from-slate-900 via-indigo-950 to-slate-900 p-6 text-white shadow-md sm:flex-row">
        <div>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-400/20 px-3 py-1 text-xs font-extrabold text-amber-300">
            <Sparkles className="h-3.5 w-3.5" /> Para Negocios y Emprendedores de Cholula
          </span>
          <h2 className="mt-2 font-display text-xl font-extrabold sm:text-2xl">
            Haz que toda la comunidad conozca tu negocio
          </h2>
          <p className="mt-1 text-sm text-white/85">
            Presencia en radio, micrositio propio, banners y cupones activos{" "}
            <strong className="text-amber-300">desde $99 al mes</strong>.
          </p>
        </div>

        <a
          href={B2B_INFO_WHATSAPP_URL}
          target="_blank"
          rel="noreferrer"
          className="inline-flex h-12 shrink-0 items-center gap-2 rounded-full bg-amber-400 px-6 text-sm font-extrabold text-slate-950 shadow-md transition-transform active:scale-95 hover:bg-amber-300"
        >
          <span>Únete ahora</span>
          <ExternalLink className="h-4 w-4" />
        </a>
      </div>
    </section>
  );
}

export function MicrositeModal({
  ally,
  onClose,
}: {
  ally: AllyMicrosite | null;
  onClose: () => void;
}) {
  if (!ally) return null;

  const waLink = `https://wa.me/${ally.whatsapp.replace(/\D/g, "")}?text=${encodeURIComponent(
    `Hola ${ally.name}, vi su micrositio en Mi Publiciudad y me interesa su promoción.`
  )}`;

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/70 p-0 backdrop-blur-sm sm:items-center sm:p-4">
      <div className="relative max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-t-3xl bg-card text-foreground shadow-2xl sm:rounded-3xl">
        <button
          type="button"
          onClick={onClose}
          aria-label="Cerrar micrositio"
          className="absolute right-3 top-3 z-20 flex h-9 w-9 items-center justify-center rounded-full bg-black/65 text-white hover:bg-black cursor-pointer"
        >
          <X className="h-5 w-5" />
        </button>

        {ally.bannerUrl && (
          <div className="aspect-[11/6] w-full bg-slate-900">
            <img src={ally.bannerUrl} alt={ally.name} className="h-full w-full object-cover" />
          </div>
        )}

        <div className="p-5 sm:p-6">
          <span className="rounded-full bg-primary/10 px-3 py-1 text-xs font-bold text-primary">
            {ally.category}
          </span>
          <h2 className="mt-2 font-display text-2xl font-extrabold">{ally.name}</h2>

          {ally.promo && (
            <div className="mt-3 rounded-2xl border border-amber-400/40 bg-amber-500/10 p-3 text-sm font-bold text-amber-700 dark:text-amber-300">
              🎁 Beneficio Mi Publiciudad: {ally.promo}
            </div>
          )}

          <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
            {ally.story || ally.description}
          </p>

          <div className="mt-4 space-y-1.5 text-xs text-muted-foreground">
            {ally.address && (
              <p className="flex items-center gap-1.5">
                <MapPin className="h-4 w-4 text-primary" /> {ally.address}
              </p>
            )}
            {ally.hours && <p>🕒 Horario: {ally.hours}</p>}
          </div>

          <div className="mt-5 flex flex-wrap items-center gap-2">
            {ally.whatsapp && (
              <a
                href={waLink}
                target="_blank"
                rel="noreferrer"
                className="inline-flex h-11 items-center gap-2 rounded-full bg-emerald-600 px-5 text-xs font-extrabold text-white hover:bg-emerald-500"
              >
                <MessageCircle className="h-4 w-4" /> Contactar por WhatsApp
              </a>
            )}
            {ally.instagram && (
              <a
                href={ally.instagram}
                target="_blank"
                rel="noreferrer"
                className="rounded-full border border-border px-3.5 py-2 text-xs font-bold hover:bg-muted"
              >
                Instagram
              </a>
            )}
            {ally.facebook && (
              <a
                href={ally.facebook}
                target="_blank"
                rel="noreferrer"
                className="rounded-full border border-border px-3.5 py-2 text-xs font-bold hover:bg-muted"
              >
                Facebook
              </a>
            )}
            {ally.tiktok && (
              <a
                href={ally.tiktok}
                target="_blank"
                rel="noreferrer"
                className="rounded-full border border-border px-3.5 py-2 text-xs font-bold hover:bg-muted"
              >
                TikTok
              </a>
            )}
            {ally.web && (
              <a
                href={ally.web}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1 rounded-full border border-border px-3.5 py-2 text-xs font-bold hover:bg-muted"
              >
                <Globe className="h-3.5 w-3.5" /> Sitio Web
              </a>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
