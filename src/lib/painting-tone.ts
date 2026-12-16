/** Whether the painting behind the clear glass is bright ("light") or dark, so text can pick the opposite ink. */
export type PaintingTone = "light" | "dark";

const LIGHT_THRESHOLD = 0.55;

/** Mean perceived brightness (0 to 1) of RGBA pixel data. */
export function meanLuma(pixels: ArrayLike<number>): number {
  let total = 0;
  let count = 0;
  for (let i = 0; i + 3 < pixels.length; i += 4) {
    total +=
      0.2126 * (pixels[i] ?? 0) + 0.7152 * (pixels[i + 1] ?? 0) + 0.0722 * (pixels[i + 2] ?? 0);
    count += 1;
  }
  return count ? total / count / 255 : 0;
}

/** Mid-tones count as dark: light ink with a dark halo holds up better over busy brushwork. */
export function toneForLuma(luma: number): PaintingTone {
  return luma > LIGHT_THRESHOLD ? "light" : "dark";
}
