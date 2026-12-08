import snackAttackImg from "@/assets/biz-snack-attack.jpg";
import edukinglishImg from "@/assets/biz-edukinglish.jpg";
import cafePortalImg from "@/assets/biz-cafe-portal.jpg";
import dentalSonrisaImg from "@/assets/biz-dental-sonrisa.jpg";
import papeleriaPiramideImg from "@/assets/biz-papeleria-piramide.jpg";
import tallerZerezotlaImg from "@/assets/biz-taller-zerezotla.jpg";
import cholulaHeroImg from "@/assets/cholula-hero.jpg";

export const CATEGORIES = [
  "Todos",
  "Comida y Cafés",
  "Educación",
  "Salud",
  "Servicios",
  "Tiendas",
] as const;

export type Category = (typeof CATEGORIES)[number];
export type BusinessCategory = Exclude<Category, "Todos">;

export interface LocalBusiness {
  id: string;
  name: string;
  category: BusinessCategory;
  rating: number;
  reviews: number;
  promoTag: string;
  shortDescription: string;
  description: string;
  address: string;
  neighborhood: string;
  hours: string;
  whatsappPhone: string;
  coverImage: string;
  gallery: readonly { src: string; caption: string }[];
  keywords: readonly string[];
  isVip?: boolean;
}

export const B2B_WHATSAPP_NUMBER = "522223881886";
export const B2B_WHATSAPP_URL =
  "https://wa.me/522223881886?text=Hola,%20me%20interesa%20sumar%20mi%20negocio%20a%20la%20comunidad%20de%20Mi%20Publiciudad";

export const RADIO_SPONSOR_WHATSAPP_URL =
  "https://wa.me/522223881886?text=Hola,%20me%20interesa%20patrocinar%20un%20espacio%20en%20Radio%20Mi%20Publiciudad";

export const BUSINESSES: readonly LocalBusiness[] = [
  {
    id: "snack-attack-cholula",
    name: "Snack Attack Cholula",
    category: "Comida y Cafés",
    rating: 4.9,
    reviews: 184,
    promoTag: "2x1 en Malteadas Jueves",
    shortDescription: "Boneless crujientes, esquites gourmet y malteadas artesanales.",
    description:
      "El punto favorito en San Pedro Cholula para antojos con amigos. Preparamos boneless bañados en 8 salsas caseras, elotes preparados y malteadas de churro hechas al momento.",
    address: "Av. Morelos 412, Centro, San Pedro Cholula, Pue.",
    neighborhood: "A 2 calles del Zócalo de Cholula",
    hours: "Mar a Dom · 13:00 – 22:30",
    whatsappPhone: "522223881886",
    coverImage: snackAttackImg,
    gallery: [
      { src: snackAttackImg, caption: "Combo Boneless + Malteada de Churro" },
      { src: cafePortalImg, caption: "Ambiente terraza familiar en Cholula" },
      { src: cholulaHeroImg, caption: "Ubicados a pasos de la Gran Pirámide" },
    ],
    keywords: ["boneless", "alitas", "esquites", "malteadas", "hamburguesas", "comida", "snacks"],
  },
  {
    id: "edukinglish-academy",
    name: "Edukinglish Academy",
    category: "Educación",
    rating: 4.8,
    reviews: 112,
    promoTag: "Clase Muestra Gratis",
    shortDescription: "Inglés conversacional para niños, jóvenes y adultos con grupos pequeños.",
    description:
      "Academia cholulteca enfocada en fluidez real desde la primera semana. Contamos con clubes de conversación, preparación Cambridge y horarios flexibles entre semana y sábados.",
    address: "Calle 6 Poniente 218, Barrio de Santiago Mixquitla, Cholula",
    neighborhood: "Zona Santiago Mixquitla, San Pedro Cholula",
    hours: "Lun a Sáb · 08:30 – 20:00",
    whatsappPhone: "522223881886",
    coverImage: edukinglishImg,
    gallery: [
      { src: edukinglishImg, caption: "Aulas interactivas de grupos reducidos" },
      { src: papeleriaPiramideImg, caption: "Material didáctico incluido" },
      { src: cholulaHeroImg, caption: "Campus accesible en San Pedro Cholula" },
    ],
    keywords: ["ingles", "clases", "escuela", "cursos", "idiomas", "academia", "certificacion"],
  },
  {
    id: "cafeteria-el-portal",
    name: "Cafetería El Portal",
    category: "Comida y Cafés",
    rating: 4.9,
    reviews: 246,
    promoTag: "2x1 en Café Local",
    shortDescription: "Café de especialidad de la Sierra Norte y pan dulce recién horneado.",
    description:
      "Disfruta el mejor espresso poblano bajo los arcos tradicionales de Los Portales. Tostamos grano de Cuetzalan cada semana y horneamos conchas de vainilla y roles de canela cada mañana.",
    address: "Portal Guerrero 15, Centro, San Pedro Cholula, Pue.",
    neighborhood: "Frente al Parque Soria y Los Portales",
    hours: "Lun a Dom · 07:30 – 21:00",
    whatsappPhone: "522223881886",
    coverImage: cafePortalImg,
    gallery: [
      { src: cafePortalImg, caption: "Latte de la Sierra y concha tibia" },
      { src: snackAttackImg, caption: "Opciones dulces y saladas todo el día" },
      { src: cholulaHeroImg, caption: "Vista inigualable del corazón de Cholula" },
    ],
    keywords: ["cafe", "cafeteria", "desayuno", "pan dulce", "latte", "postres", "portales"],
  },
  {
    id: "consultorio-dental-sonrisa",
    name: "Consultorio Dental Sonrisa",
    category: "Salud",
    rating: 5.0,
    reviews: 97,
    promoTag: "15% en Limpieza Dental",
    shortDescription: "Odontología preventiva, blanqueamiento y ortodoncia sin dolor.",
    description:
      "Atención cálida con tecnología digital para toda la familia en Cholula y Puebla. Limpieza ultrasónica, resinas estéticas, diagnóstico con cámara intraoral y planes accesibles.",
    address: "Blvd. Forjadores 1204, Local 4, San Pedro Cholula, Pue.",
    neighborhood: "Corredor Blvd. Forjadores · Estacionamiento propio",
    hours: "Lun a Sáb · 09:00 – 19:30",
    whatsappPhone: "522223881886",
    coverImage: dentalSonrisaImg,
    gallery: [
      { src: dentalSonrisaImg, caption: "Consultorio equipado con tecnología digital" },
      { src: cholulaHeroImg, caption: "Fácil acceso desde Cholula y Puebla" },
      { src: edukinglishImg, caption: "Atención amable para niños y adultos" },
    ],
    keywords: ["dentista", "dental", "limpieza", "ortodoncia", "salud", "blanqueamiento", "clinica"],
  },
  {
    id: "papeleria-la-piramide",
    name: "Papelería y Arte La Pirámide",
    category: "Tiendas",
    rating: 4.8,
    reviews: 138,
    promoTag: "10% en Papelería y Arte",
    shortDescription: "Útiles escolares, acuarelas, plumones lettering e impresiones láser.",
    description:
      "Todo para estudiantes, arquitectos y creativos de Cholula. Surtimos listas escolares completas con entrega el mismo día, cuadernos artesanales, material de arte y centro de copiado.",
    address: "Av. Miguel Alemán 308, Barrio de San Miguel Tianguisnahuitl",
    neighborhood: "A 3 minutos de la UDLAP y el Centro",
    hours: "Lun a Sáb · 08:00 – 20:00",
    whatsappPhone: "522223881886",
    coverImage: papeleriaPiramideImg,
    gallery: [
      { src: papeleriaPiramideImg, caption: "Plumones, cuadernos y materiales creativos" },
      { src: edukinglishImg, caption: "Listas escolares y paquetes universitarios" },
      { src: cholulaHeroImg, caption: "Entrega rápida en San Pedro Cholula" },
    ],
    keywords: ["papeleria", "utiles", "impresiones", "arte", "cuadernos", "tienda", "regalos"],
  },
  {
    id: "taller-express-zerezotla",
    name: "Taller Express Zerezotla",
    category: "Servicios",
    rating: 4.9,
    reviews: 163,
    promoTag: "Diagnóstico Gratis",
    shortDescription: "Afinación, frenos, cambio de aceite y escaneo automotriz garantizado.",
    description:
      "Mecánica honesta y transparente con presupuesto previo por WhatsApp. Especialistas en mantenimiento preventivo, suspensión, frenos y preparación para verificación vehicular en Puebla.",
    address: "Calz. Guadalupe 820, San Cristóbal Tepontla, Cholula, Pue.",
    neighborhood: "Rumbo al Cerro Zapotecas / Zerezotla",
    hours: "Lun a Sáb · 08:30 – 18:30",
    whatsappPhone: "522223881886",
    coverImage: tallerZerezotlaImg,
    gallery: [
      { src: tallerZerezotlaImg, caption: "Bahía limpia y diagnóstico computarizado" },
      { src: cholulaHeroImg, caption: "Servicio confiable en Cholula y Puebla" },
      { src: dentalSonrisaImg, caption: "Sala de espera cómoda con Wi-Fi" },
    ],
    keywords: ["taller", "mecanico", "auto", "frenos", "aceite", "afinacion", "servicios"],
  },
];

export interface WheelPrize {
  id: string;
  label: string;
  shortLabel: string;
  partner: string;
  code: string;
  fill: string;
  textFill: string;
}

export const WHEEL_PRIZES: readonly WheelPrize[] = [
  {
    id: "cafe-2x1",
    label: "2x1 en Café Local",
    shortLabel: "2x1 Café",
    partner: "Cafetería El Portal",
    code: "CHOLULA-CAFE2X1",
    fill: "#2563EB",
    textFill: "#FFFFFF",
  },
  {
    id: "papeleria-10",
    label: "10% en Papelería",
    shortLabel: "10% Papelería",
    partner: "Papelería La Pirámide",
    code: "ARTE-10PUE",
    fill: "#F59E0B",
    textFill: "#0F172A",
  },
  {
    id: "clase-gratis",
    label: "Clase Muestra Gratis",
    shortLabel: "Clase Gratis",
    partner: "Edukinglish Academy",
    code: "INGLES-VIP",
    fill: "#0F172A",
    textFill: "#FFFFFF",
  },
  {
    id: "postre-snack",
    label: "Malteada al 2x1",
    shortLabel: "2x1 Malteada",
    partner: "Snack Attack Cholula",
    code: "SNACK-2X1",
    fill: "#1D4ED8",
    textFill: "#FFFFFF",
  },
  {
    id: "dental-15",
    label: "15% Limpieza Dental",
    shortLabel: "15% Dental",
    partner: "Dental Sonrisa",
    code: "SONRISA-15",
    fill: "#FBBF24",
    textFill: "#0F172A",
  },
  {
    id: "auto-check",
    label: "Escaneo Auto Gratis",
    shortLabel: "Escaneo Gratis",
    partner: "Taller Zerezotla",
    code: "AUTO-CHECK",
    fill: "#1E293B",
    textFill: "#FFFFFF",
  },
];

export interface BoardStop {
  id: string;
  name: string;
  zone: string;
  reward: string;
  priceCoins: number;
}

export const MONEYPOLY_STOPS: readonly BoardStop[] = [
  {
    id: "piramide",
    name: "Gran Pirámide",
    zone: "Casilla Salida",
    reward: "+200 Monedas Cholula",
    priceCoins: 0,
  },
  {
    id: "portal",
    name: "Cafetería El Portal",
    zone: "Los Portales",
    reward: "Cupón 2x1 en Latte",
    priceCoins: 120,
  },
  {
    id: "snack",
    name: "Snack Attack",
    zone: "Av. Morelos",
    reward: "Papas gratis en tu combo",
    priceCoins: 150,
  },
  {
    id: "edukinglish",
    name: "Edukinglish",
    zone: "Mixquitla",
    reward: "1ª clase gratis + evaluación",
    priceCoins: 180,
  },
  {
    id: "sonrisa",
    name: "Dental Sonrisa",
    zone: "Blvd. Forjadores",
    reward: "15% en limpieza ultrasónica",
    priceCoins: 220,
  },
  {
    id: "papeleria",
    name: "La Pirámide Arte",
    zone: "Av. Miguel Alemán",
    reward: "10% en compras + 5 copias",
    priceCoins: 110,
  },
];

export function normalizeSearchText(value: string): string {
  return value
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .trim();
}

export function filterBusinesses(
  items: readonly LocalBusiness[],
  query: string,
  category: Category,
): LocalBusiness[] {
  const cleanQuery = normalizeSearchText(query);
  return items.filter((biz) => {
    if (category !== "Todos" && biz.category !== category) {
      return false;
    }
    if (!cleanQuery) {
      return true;
    }
    const haystack = normalizeSearchText(
      [biz.name, biz.category, biz.promoTag, biz.shortDescription, biz.neighborhood, ...biz.keywords].join(
        " ",
      ),
    );
    return haystack.includes(cleanQuery);
  });
}

export function buildBusinessWhatsAppUrl(biz: LocalBusiness): string {
  const message = `Hola ${biz.name}, los vi en Mi Publiciudad y me gustaría pedir más información sobre su promo "${biz.promoTag}".`;
  return `https://wa.me/${biz.whatsappPhone}?text=${encodeURIComponent(message)}`;
}

export function buildPrizeWhatsAppUrl(prize: WheelPrize): string {
  const message = `¡Hola Mi Publiciudad! Gané "${prize.label}" (${prize.partner}) en la Ruleta de Recompensas. Mi código es ${prize.code}. ¿Cómo lo canjeo?`;
  return `https://wa.me/${B2B_WHATSAPP_NUMBER}?text=${encodeURIComponent(message)}`;
}
