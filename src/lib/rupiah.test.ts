import { describe, expect, it } from "vitest";
import { parseRupiah, raisedLine, rupiah } from "./rupiah";

describe("rupiah", () => {
  it("writes dots between thousands and no space after Rp", () => {
    expect(rupiah(1_250_000)).toBe("Rp1.250.000");
    expect(rupiah(0)).toBe("Rp0");
  });

  it("keeps the unique code's last digits", () => {
    expect(rupiah(100_123)).toBe("Rp100.123");
  });

  it("says raised and target in words", () => {
    expect(raisedLine(48_320_456, 75_000_000)).toBe("Terkumpul Rp48.320.456 dari Rp75.000.000");
  });
});

describe("parseRupiah", () => {
  it("reads what the field shows back into a number", () => {
    expect(parseRupiah("75.000.000")).toBe(75_000_000);
    expect(parseRupiah("Rp 1.000")).toBe(1000);
    expect(parseRupiah("")).toBe(0);
  });
});
