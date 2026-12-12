import { useEffect, useState } from "react";
import { paintingUrl, type Painting } from "../data/paintings";

export function BackgroundPainting({ painting }: { painting: Painting | null }) {
  const [loaded, setLoaded] = useState(false);
  const src = painting ? paintingUrl(painting) : null;

  useEffect(() => {
    setLoaded(false);
    if (!src) return;
    const img = new Image();
    img.fetchPriority = "high";
    img.onload = () => setLoaded(true);
    img.src = src;
  }, [src]);

  return (
    <div className="fixed inset-0 -z-10 h-dvh w-full overflow-hidden bg-(image:--gradient-fallback)">
      {src && painting && (
        <img
          src={src}
          alt={`${painting.title} by ${painting.artist}, ${painting.year}`}
          fetchPriority="high"
          decoding="async"
          className={`h-full w-full object-cover transition-opacity duration-[600ms] ${loaded ? "opacity-100" : "opacity-0"}`}
        />
      )}
      <div className="pointer-events-none absolute inset-0 bg-(image:--gradient-vignette)" />
    </div>
  );
}
