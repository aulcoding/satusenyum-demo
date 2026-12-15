import { describe, expect, it } from "vitest";
import { ago, wib, wibShort } from "./wib";

describe("wib", () => {
  it("writes the moment in Jakarta time, whatever zone the phone is in", () => {
    expect(wib("2026-12-08T07:32:00Z")).toBe("Selasa, 8 Desember 2026 pukul 14.32");
    expect(wib("2026-12-08T14:32:00+07:00")).toBe("Selasa, 8 Desember 2026 pukul 14.32");
  });
});

describe("wibShort", () => {
  it("writes a list row's moment in WIB", () => {
    expect(wibShort("2026-12-07T07:32:00Z")).toBe("7 Des 2026, 14.32");
  });
});

describe("ago", () => {
  const now = Date.parse("2026-12-08T10:00:00Z");

  it("says how long ago in words", () => {
    expect(ago("2026-12-08T09:25:00Z", now)).toBe("35 menit yang lalu");
    expect(ago("2026-12-08T08:00:00Z", now)).toBe("2 jam yang lalu");
    expect(ago("2026-12-07T09:00:00Z", now)).toBe("kemarin");
  });

  it("rolls over to the next unit instead of saying 60 menit or 24 jam", () => {
    expect(ago("2026-12-08T09:00:24Z", now)).toBe("1 jam yang lalu");
    expect(ago("2026-12-07T10:24:00Z", now)).toBe("kemarin");
  });
});
