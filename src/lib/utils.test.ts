import { describe, expect, it } from "vitest";
import { cn } from "./utils";

describe("cn", () => {
  it("keeps a size of the type scale beside a text colour", () => {
    expect(cn("text-small", "text-accent-foreground")).toBe("text-small text-accent-foreground");
  });

  it("lets a later size of the scale win over an earlier one", () => {
    expect(cn("text-body", "text-small")).toBe("text-small");
  });
});
