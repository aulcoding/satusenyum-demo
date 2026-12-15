import { describe, expect, it } from "vitest";
import { slugify } from "./slug";

describe("slugify", () => {
  it("lowercases and joins words with one dash", () => {
    expect(slugify("Sumur Bor  untuk Desa Sukamaju!")).toBe("sumur-bor-untuk-desa-sukamaju");
  });

  it("drops accents and trims dashes at the ends", () => {
    expect(slugify(" Café & Musala ")).toBe("cafe-musala");
  });
});
