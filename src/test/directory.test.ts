import { describe, expect, it } from "vitest";
import {
  B2B_WHATSAPP_URL,
  BUSINESSES,
  buildPrizeWhatsAppUrl,
  filterBusinesses,
  WHEEL_PRIZES,
} from "@/data/directory";

describe("Mi Publiciudad directory & rewards rules", () => {
  it("ships 6 local Cholula & Puebla businesses", () => {
    expect(BUSINESSES).toHaveLength(6);
  });

  it("filters businesses by category and Spanish accent-insensitive search", () => {
    const cafeMatches = filterBusinesses(BUSINESSES, "cafeteria", "Todos");
    expect(cafeMatches.map((b) => b.id)).toContain("cafeteria-el-portal");

    const eduOnly = filterBusinesses(BUSINESSES, "", "Educación");
    expect(eduOnly.map((b) => b.id)).toEqual(["edukinglish-academy"]);

    const noMatch = filterBusinesses(BUSINESSES, "sushi", "Salud");
    expect(noMatch).toHaveLength(0);
  });

  it("uses the exact B2B WhatsApp lead link", () => {
    expect(B2B_WHATSAPP_URL).toBe(
      "https://wa.me/522211620366?text=Hola,%20me%20interesa%20anunciar%20mi%20negocio%20en%20Mi%20Publiciudad",
    );
  });

  it("builds a WhatsApp claim link containing the won prize and code", () => {
    const firstPrize = WHEEL_PRIZES[0];
    expect(firstPrize).toBeDefined();
    if (!firstPrize) return;
    const url = buildPrizeWhatsAppUrl(firstPrize);
    expect(url).toContain("https://wa.me/522211620366?text=");
    expect(decodeURIComponent(url)).toContain(firstPrize.label);
    expect(decodeURIComponent(url)).toContain(firstPrize.code);
  });
});