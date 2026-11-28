import { Gamepad2, Globe, MessageCircle, Percent } from "lucide-react";
import { Button } from "@/components/ui/button";
import { B2B_INFO_WHATSAPP_URL, B2B_STARTING_PRICE_MXN } from "@/config";

const BENEFITS = [
  {
    Icon: Percent,
    title: "Cero comisiones por venta",
    detail: "Tus clientes te escriben directo a tu WhatsApp; cada venta es 100% tuya.",
  },
  {
    Icon: Globe,
    title: "Micrositio listo en 24h",
    detail: "Galería de fotos, mapa, horario, promociones y botón de pedido en un día.",
  },
  {
    Icon: Gamepad2,
    title: "Publicidad dentro de videojuegos",
    detail: "Tu marca aparece en experiencias y retos locales de Mi Publiciudad.",
  },
] as const;

const PRICE_BADGE = `Planes flexibles desde $${B2B_STARTING_PRICE_MXN} MXN/mes • Muestra gratis sin compromiso`;

export function B2BSection() {
  return (
    <section id="anuncia" className="bg-navy py-14 text-navy-foreground md:py-20">
      <div className="mx-auto max-w-6xl px-4 md:px-6">
        <div className="max-w-2xl">
          <h2 className="font-display text-2xl font-extrabold tracking-tight sm:text-3xl md:text-4xl">
            Haz crecer tu negocio en Mi Publiciudad
          </h2>
          <p className="mt-2.5 text-sm leading-relaxed text-navy-foreground/75 sm:text-base">
            Conecta con miles de vecinos, estudiantes y visitantes en San Pedro Cholula y Puebla sin
            pagar comisiones por pedido.
          </p>
        </div>

        <div className="mt-8 rounded-2xl border border-navy-foreground/15 bg-navy-muted/50 p-5 shadow-xl sm:p-7">
          <div className="grid gap-6 md:grid-cols-3">
            {BENEFITS.map(({ Icon, title, detail }) => (
              <div key={title} className="flex gap-3.5">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary/20 text-reward">
                  <Icon className="h-5 w-5" />
                </div>
                <div>
                  <h3 className="font-display text-base font-bold text-navy-foreground">{title}</h3>
                  <p className="mt-1 text-sm leading-relaxed text-navy-foreground/75">{detail}</p>
                </div>
              </div>
            ))}
          </div>

          <div className="mt-7 flex flex-col items-start gap-4 border-t border-navy-foreground/15 pt-6 sm:flex-row sm:items-center sm:justify-between">
            <span className="inline-flex rounded-full border border-navy-foreground/15 bg-navy-muted/70 px-3.5 py-2 text-xs font-medium leading-relaxed text-navy-foreground/85">
              {PRICE_BADGE}
            </span>
            <Button variant="whatsapp" size="lg" className="h-12 w-full rounded-xl text-sm sm:w-auto" asChild>
              <a href={B2B_INFO_WHATSAPP_URL} target="_blank" rel="noreferrer">
                <MessageCircle className="h-4 w-4" />
                Solicitar información y muestra gratis
              </a>
            </Button>
          </div>
        </div>
      </div>
    </section>
  );
}
