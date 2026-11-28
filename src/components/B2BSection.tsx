import { Check, Gamepad2, Globe, MessageCircle, Percent } from "lucide-react";
import { Button } from "@/components/ui/button";
import { B2B_WHATSAPP_URL } from "@/data/directory";

const BENEFITS = [
  {
    Icon: Percent,
    title: "Cero comisiones",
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
    detail: "Tu marca aparece en la Ruleta de Recompensas y el tablero de Moneypoly Local.",
  },
] as const;

const PLANS = [
  {
    name: "Plan Destacado",
    price: "$349",
    period: "/mes",
    subtitle: "Ideal para comercios locales que quieren más pedidos diarios.",
    featured: false,
    features: [
      "Micrositio completo listo en 24 horas",
      "Botón directo a tu WhatsApp sin comisiones",
      "1 promoción activa en Recomendados",
      "Ubicación y horario verificados en Cholula/Puebla",
    ],
  },
  {
    name: "Plan Socio VIP",
    price: "$799",
    period: "/mes",
    subtitle: "Máxima visibilidad en juegos, radio y portada principal.",
    featured: true,
    features: [
      "Todo lo incluido en el Plan Destacado",
      "Presencia en Ruleta de Recompensas y Moneypoly Local",
      "Mención semanal en Radio Mi Publiciudad",
      "Posición prioritaria en búsquedas y cupones",
    ],
  },
] as const;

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

        <div className="mt-8 grid gap-4 md:grid-cols-3">
          {BENEFITS.map(({ Icon, title, detail }) => (
            <div
              key={title}
              className="rounded-2xl border border-navy-foreground/12 bg-navy-muted/65 p-5"
            >
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary/20 text-reward">
                <Icon className="h-5 w-5" />
              </div>
              <h3 className="mt-3.5 font-display text-base font-bold text-navy-foreground">
                {title}
              </h3>
              <p className="mt-1 text-sm leading-relaxed text-navy-foreground/75">{detail}</p>
            </div>
          ))}
        </div>

        <div className="mt-8 grid gap-5 md:grid-cols-2">
          {PLANS.map((plan) => (
            <div
              key={plan.name}
              className={`flex flex-col justify-between rounded-2xl p-6 ${
                plan.featured
                  ? "border-2 border-reward bg-card text-card-foreground shadow-xl"
                  : "border border-navy-foreground/15 bg-navy-muted/50 text-navy-foreground"
              }`}
            >
              <div>
                <div className="flex items-center justify-between gap-2">
                  <h3 className="font-display text-xl font-extrabold">{plan.name}</h3>
                  {plan.featured ? (
                    <span className="rounded-full bg-reward px-3 py-1 text-xs font-bold text-reward-foreground">
                      Más popular
                    </span>
                  ) : null}
                </div>
                <p
                  className={`mt-1.5 text-sm ${
                    plan.featured ? "text-muted-foreground" : "text-navy-foreground/75"
                  }`}
                >
                  {plan.subtitle}
                </p>
                <div className="mt-4 flex items-baseline gap-1">
                  <span className="font-display text-4xl font-extrabold tracking-tight">
                    {plan.price}
                  </span>
                  <span
                    className={`text-sm font-medium ${
                      plan.featured ? "text-muted-foreground" : "text-navy-foreground/70"
                    }`}
                  >
                    MXN{plan.period}
                  </span>
                </div>
                <ul className="mt-5 space-y-2.5 text-sm">
                  {plan.features.map((feat) => (
                    <li key={feat} className="flex items-start gap-2.5">
                      <Check
                        className={`mt-0.5 h-4 w-4 shrink-0 ${
                          plan.featured ? "text-primary" : "text-reward"
                        }`}
                      />
                      <span>{feat}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="mt-6">
                <Button
                  variant={plan.featured ? "reward" : "whatsapp"}
                  size="lg"
                  className="h-12 w-full rounded-xl text-sm"
                  asChild
                >
                  <a href={B2B_WHATSAPP_URL} target="_blank" rel="noreferrer">
                    <MessageCircle className="h-4 w-4" />
                    Contratar por WhatsApp
                  </a>
                </Button>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}