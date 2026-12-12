import { useState } from "react";
import { paintingUrl, type Painting } from "../data/paintings";

export function BackgroundPainting({ painting, cached = false }: { painting: Painting | null; cached?: boolean }) {
  const [decodedSrc, setDecodedSrc] = useState<string | null>(null);
  const src = painting ? paintingUrl(painting) : null;
  const loaded = cached || decodedSrc === src;

  return (
    <div className="fixed inset-0 -z-10 h-dvh w-full overflow-hidden bg-(image:--gradient-fallback)">
      {src && painting && (
        <img
          src={src}
          alt={`${painting.title} by ${painting.artist}, ${painting.year}`}
          fetchPriority="high"
          decoding="async"
          onLoad={async (event) => {
            const image = event.currentTarget;
            try { await image.decode(); } catch {}
            setDecodedSrc(src);
          }}
          className={`h-full w-full object-cover ${cached ? "" : "transition-opacity duration-[600ms] motion-reduce:transition-none"} ${loaded ? "opacity-100" : "opacity-0"}`}
        />
      )}
      <div className="pointer-events-none absolute inset-0 bg-(image:--gradient-vignette)" />
    </div>
  );
}
