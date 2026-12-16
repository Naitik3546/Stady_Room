import { describe, expect, it } from "vitest";
import { meanLuma, toneForLuma } from "../lib/painting-tone";

const fill = (r: number, g: number, b: number) =>
  Array.from({ length: 16 }, () => [r, g, b, 255]).flat();

describe("painting tone", () => {
  it("treats a bright painting as light, so text turns dark", () => {
    expect(toneForLuma(meanLuma(fill(235, 225, 200)))).toBe("light");
  });
  it("treats a night painting as dark, so text turns light", () => {
    expect(toneForLuma(meanLuma(fill(20, 35, 80)))).toBe("dark");
  });
  it("keeps light text over mid-tones", () => {
    expect(toneForLuma(meanLuma(fill(128, 128, 128)))).toBe("dark");
  });
});
