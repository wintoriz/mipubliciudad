import {
  B2B_WHATSAPP_NUMBER,
  BUSINESSES,
  CATEGORIES,
  normalizeSearchText,
  type BusinessCategory,
  type LocalBusiness,
} from "@/data/directory";

export const GOOGLE_SHEET_CSV_URL =
  "https://docs.google.com/spreadsheets/d/e/2PACX-1vSe9RHj5bi2HvmcsjGgiVRR5s15GFKPoBpB89zS2VbZipqn0Q7jFzb7o1TQNNygtanqZypWduEyt2Kz/pub?gid=0&single=true&output=csv";

const REQUIRED_COLUMNS = [
  "id",
  "name",
  "category",
  "description",
  "address",
  "hours",
  "whatsapp",
  "promo",
  "rating",
  "image_url",
  "is_vip",
] as const;

type CsvColumn = (typeof REQUIRED_COLUMNS)[number];

/** Parses RFC-style CSV, including quoted commas, escaped quotes and multiline fields. */
export function parseCsvRows(csv: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let field = "";
  let inQuotes = false;
  const source = csv.replace(/^\uFEFF/, "");

  for (let index = 0; index < source.length; index += 1) {
    const character = source[index] ?? "";

    if (character === '"') {
      if (inQuotes && source[index + 1] === '"') {
        field += '"';
        index += 1;
      } else {
        inQuotes = !inQuotes;
      }
      continue;
    }

    if (character === "," && !inQuotes) {
      row.push(field);
      field = "";
      continue;
    }

    if ((character === "\n" || character === "\r") && !inQuotes) {
      if (character === "\r" && source[index + 1] === "\n") {
        index += 1;
      }
      row.push(field);
      rows.push(row);
      row = [];
      field = "";
      continue;
    }

    field += character;
  }

  row.push(field);
  rows.push(row);

  return rows.filter((cells) => cells.some((cell) => cell.trim().length > 0));
}

function parseBoolean(value: string): boolean {
  return ["true", "1", "yes", "si", "sí", "vip"].includes(normalizeSearchText(value));
}

function parseRating(value: string): number {
  const parsed = Number.parseFloat(value.replace(",", "."));
  return Number.isFinite(parsed) ? Math.min(5, Math.max(0, parsed)) : 0;
}

function safeImageUrl(value: string, fallback: string): string {
  return /^https?:\/\//i.test(value) ? value : fallback;
}

export function parseLiveDirectoryCsv(csv: string): LocalBusiness[] {
  const [headerRow, ...dataRows] = parseCsvRows(csv);
  if (!headerRow) {
    throw new Error("La hoja del directorio está vacía.");
  }

  const headers = headerRow.map((header) => normalizeSearchText(header));
  const columnIndexes = new Map<CsvColumn, number>();

  for (const column of REQUIRED_COLUMNS) {
    const index = headers.indexOf(column);
    if (index === -1) {
      throw new Error(`Falta la columna requerida: ${column}`);
    }
    columnIndexes.set(column, index);
  }

  const businesses = dataRows
    .map((row, rowIndex): LocalBusiness | null => {
      const read = (column: CsvColumn) => row[columnIndexes.get(column) ?? -1]?.trim() ?? "";
      const id = read("id");
      const name = read("name");
      const rawCategory = read("category");
      const category = CATEGORIES.find(
        (value): value is BusinessCategory =>
          value !== "Todos" && normalizeSearchText(value) === normalizeSearchText(rawCategory),
      );

      if (!id || !name || !category) {
        return null;
      }

      const description = read("description");
      const fallbackImage = BUSINESSES[rowIndex % BUSINESSES.length]?.coverImage ?? "";
      const coverImage = safeImageUrl(read("image_url"), fallbackImage);
      const whatsapp = read("whatsapp").replace(/\D/g, "");

      return {
        id,
        name,
        category,
        rating: parseRating(read("rating")),
        reviews: 0,
        promoTag: read("promo"),
        shortDescription: description,
        description,
        address: read("address"),
        neighborhood: "",
        hours: read("hours"),
        whatsappPhone: whatsapp || B2B_WHATSAPP_NUMBER,
        coverImage,
        gallery: coverImage ? [{ src: coverImage, caption: name }] : [],
        keywords: [name, category, description, read("promo"), read("address")],
        isVip: parseBoolean(read("is_vip")),
      } satisfies LocalBusiness;
    })
    .filter((business): business is LocalBusiness => business !== null);

  if (businesses.length === 0) {
    throw new Error("La hoja no contiene negocios válidos.");
  }

  return businesses;
}

export async function fetchLiveBusinesses(
  fetchImpl: typeof fetch = globalThis.fetch,
  signal?: AbortSignal,
): Promise<readonly LocalBusiness[]> {
  try {
    const response = await fetchImpl(GOOGLE_SHEET_CSV_URL, {
      signal: signal ?? null,
      headers: { Accept: "text/csv" },
    });
    if (!response.ok) {
      throw new Error(`La hoja respondió con estado ${response.status}.`);
    }
    return parseLiveDirectoryCsv(await response.text());
  } catch (error) {
    console.warn("No se pudo actualizar el directorio; se muestran los comercios de muestra.", error);
    return BUSINESSES;
  }
}
