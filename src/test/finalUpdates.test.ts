import { describe, expect, it } from "vitest";
import {
  B2B_INFO_WHATSAPP_URL,
  B2B_STARTING_PRICE_MXN,
  RADIO_STREAM_URL,
  RALLY_GAME_URL,
} from "@/config";

describe("Final directory, game, radio and B2B rules", () => {
  it("opens the exact Rally Mi Publiciudad game URL", () => {
    expect(RALLY_GAME_URL).toBe("https://wintoriz.github.io/rally-mipubliciudad/");
  });

  it("leaves the HTML5 radio stream configurable with an empty default", () => {
    expect(RADIO_STREAM_URL).toBe("");
  });

  it("advertises flexible B2B plans from exactly $99 MXN per month", () => {
    expect(B2B_STARTING_PRICE_MXN).toBe(99);
  });

  it("uses the exact private-plan WhatsApp information link", () => {
    expect(B2B_INFO_WHATSAPP_URL).toBe(
      "https://wa.me/522211620366?text=Hola,%20me%20interesa%20conocer%20los%20planes%20para%20anunciar%20mi%20negocio%20en%20Mi%20Publiciudad",
    );
  });
});
