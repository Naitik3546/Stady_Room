import { useEffect, useState } from "react";
import { meanLuma, toneForLuma, type PaintingTone } from "../lib/painting-tone";

const SIZE = 24;

/** Samples the painting once it has loaded; stays "dark" (light ink) until then or if it cannot be read. */
export function usePaintingTone(src: string | null): PaintingTone {
  const [tone, setTone] = useState<PaintingTone>("dark");

  useEffect(() => {
    if (!src) return undefined;
    let active = true;
    const image = new Image();
    image.onload = () => {
      if (!active) return;
      try {
        const canvas = document.createElement("canvas");
        canvas.width = SIZE;
        canvas.height = SIZE;
        const context = canvas.getContext("2d", { willReadFrequently: true });
        if (!context) return;
        context.drawImage(image, 0, 0, SIZE, SIZE);
        setTone(toneForLuma(meanLuma(context.getImageData(0, 0, SIZE, SIZE).data)));
      } catch {
        setTone("dark");
      }
    };
    image.src = src;
    return () => {
      active = false;
      image.onload = null;
    };
  }, [src]);

  return tone;
}
