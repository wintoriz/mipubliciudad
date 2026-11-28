import { afterEach, describe, expect, it, vi } from "vitest";
import { BUSINESSES } from "@/data/directory";
import {
  fetchLiveBusinesses,
  GOOGLE_SHEET_CSV_URL,
  parseLiveDirectoryCsv,
} from "@/data/liveDirectory";

const HEADER =
  "id,name,category,description,address,hours,whatsapp,promo,rating,image_url,is_vip";

afterEach(() => {
  vi.restoreAllMocks();
});

describe("Google Sheets live directory", () => {
  it("uses the exact published CSV URL", () => {
    expect(GOOGLE_SHEET_CSV_URL).toBe(
      "https://docs.google.com/spreadsheets/d/e/2PACX-1vSe9RHj5bi2HvmcsjGgiVRR5s15GFKPoBpB89zS2VbZipqn0Q7jFzb7o1TQNNygtanqZypWduEyt2Kz/pub?gid=0&single=true&output=csv",
    );
  });

  it("maps every column and preserves commas and escaped quotes inside quoted fields", () => {
    const csv = `${HEADER}\r\n7,"Café ""La Pirámide""",Comida y Cafés,"Café, pan y postres.","Centro, Cholula",Lun-Dom 8:00-20:00,+52 221 162 0366,"2x1 en café, lunes",4.7,https://example.com/cafe.jpg,TRUE`;

    const businesses = parseLiveDirectoryCsv(csv);

    expect(businesses).toHaveLength(1);
    expect(businesses[0]).toMatchObject({
      id: "7",
      name: 'Café "La Pirámide"',
      category: "Comida y Cafés",
      description: "Café, pan y postres.",
      address: "Centro, Cholula",
      hours: "Lun-Dom 8:00-20:00",
      whatsappPhone: "522211620366",
      promoTag: "2x1 en café, lunes",
      rating: 4.7,
      coverImage: "https://example.com/cafe.jpg",
      isVip: true,
    });
  });

  it("maps a FALSE is_vip value to false", () => {
    const csv = `${HEADER}\n8,Negocio Local,Servicios,Servicios locales,Puebla,Lun-Vie 9:00-18:00,522211620366,Diagnóstico gratis,5.0,https://example.com/local.jpg,FALSE`;

    expect(parseLiveDirectoryCsv(csv)[0]?.isVip).toBe(false);
  });

  it("returns all six sample businesses when the sheet request fails", async () => {
    vi.spyOn(console, "warn").mockImplementation(() => undefined);
    const failingFetch = vi.fn(async () => {
      throw new Error("Sin conexión");
    }) as unknown as typeof fetch;

    const businesses = await fetchLiveBusinesses(failingFetch);

    expect(businesses).toEqual(BUSINESSES);
    expect(businesses).toHaveLength(6);
  });
});
