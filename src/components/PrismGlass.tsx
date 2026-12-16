import { useEffect, useId, useRef, useState } from "react";

let svgBackdropSupport: boolean | null = null;

/** Only Chromium renders an SVG url() inside backdrop-filter; CSS.supports reports it unreliably elsewhere. */
function supportsSvgBackdrop() {
  if (svgBackdropSupport !== null) return svgBackdropSupport;
  if (typeof window === "undefined") return false;
  const ua = navigator.userAgent;
  const chromium = /Chrome\/|Chromium\/|Edg\//.test(ua) && !/Firefox|FxiOS|CriOS/.test(ua);
  svgBackdropSupport = chromium && CSS.supports("backdrop-filter", "url(#prism-warp)");
  return svgBackdropSupport;
}

/** Longest side of the offscreen map; feImage stretches it back to the card's real size. */
const MAP_MAX = 640;

/**
 * Rounded-rect displacement map. Centre is neutral rgb(128,128,128); across the bevel R (x) and
 * G (y) ramp along the edge normal so the backdrop is pulled inward like thick curved glass.
 * B carries the edge strength and is used as the mask for chromatic dispersion.
 */
function drawDisplacementMap(width: number, height: number, radius: number, bevel: number) {
  const res = Math.min(1, MAP_MAX / Math.max(width, height));
  const w = Math.max(2, Math.round(width * res));
  const h = Math.max(2, Math.round(height * res));
  const r = Math.min(radius, width / 2, height / 2) * res;
  const b = Math.max(1, bevel * res);
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d");
  if (!ctx) return null;
  const image = ctx.createImageData(w, h);
  const data = image.data;
  const hx = w / 2;
  const hy = h / 2;

  for (let y = 0; y < h; y++) {
    const py = y + 0.5 - hy;
    const qy = Math.abs(py) - (hy - r);
    for (let x = 0; x < w; x++) {
      const px = x + 0.5 - hx;
      const qx = Math.abs(px) - (hx - r);
      let distance: number;
      let nx: number;
      let ny: number;
      if (qx > 0 && qy > 0) {
        const len = Math.hypot(qx, qy) || 1;
        distance = r - len;
        nx = qx / len;
        ny = qy / len;
      } else if (qx > qy) {
        distance = r - qx;
        nx = 1;
        ny = 0;
      } else {
        distance = r - qy;
        nx = 0;
        ny = 1;
      }
      nx *= Math.sign(px) || 1;
      ny *= Math.sign(py) || 1;
      const t = Math.min(1, Math.max(0, 1 - distance / b));
      const strength = t * t * (3 - 2 * t);
      const i = (y * w + x) * 4;
      data[i] = 128 - nx * strength * 127;
      data[i + 1] = 128 - ny * strength * 127;
      data[i + 2] = strength * 255;
      data[i + 3] = 255;
    }
  }
  ctx.putImageData(image, 0, 0);
  return canvas.toDataURL();
}

type Map = { url: string; width: number; height: number };

/**
 * Optical "Prism Warp" glass layer. Place it as a child of a positioned, isolated surface:
 * it sits behind the surface's content and refracts the painting through its own bevel.
 */
export function PrismGlass({ bevel = 20, scale = 45 }: { bevel?: number; scale?: number }) {
  const layer = useRef<HTMLSpanElement>(null);
  const filterId = `prism-warp-${useId().replace(/:/g, "")}`;
  const [svg, setSvg] = useState(false);
  const [map, setMap] = useState<Map | null>(null);

  useEffect(() => {
    setSvg(supportsSvgBackdrop());
  }, []);

  useEffect(() => {
    const el = layer.current;
    if (!svg || !el) return;
    let frame = 0;
    let last = "";
    const redraw = () => {
      const width = Math.round(el.offsetWidth);
      const height = Math.round(el.offsetHeight);
      const radius = parseFloat(getComputedStyle(el).borderTopLeftRadius) || 0;
      const key = `${width}x${height}x${radius}`;
      if (!width || !height || key === last) return;
      last = key;
      const url = drawDisplacementMap(width, height, radius, bevel);
      if (url) setMap({ url, width, height });
    };
    const observer = new ResizeObserver(() => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(redraw);
    });
    observer.observe(el);
    redraw();
    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
    };
  }, [svg, bevel]);

  const warp = svg && map;

  return (
    <span
      ref={layer}
      aria-hidden="true"
      className={`pointer-events-none absolute inset-0 -z-10 block rounded-[inherit] border border-white/45 bg-white/[0.04] shadow-[inset_0_1.5px_2px_rgba(255,255,255,0.75),inset_0_-2px_6px_rgba(0,0,0,0.25)] ${warp ? "" : "backdrop-blur-md"}`}
      style={
        warp
          ? {
              backdropFilter: `url(#${filterId}) saturate(1.3) contrast(1.06)`,
              WebkitBackdropFilter: `url(#${filterId}) saturate(1.3)`,
            }
          : undefined
      }
    >
      {warp ? (
        <svg width="0" height="0" className="absolute" focusable="false">
          <filter
            id={filterId}
            filterUnits="userSpaceOnUse"
            primitiveUnits="userSpaceOnUse"
            x="0"
            y="0"
            width={map.width}
            height={map.height}
            colorInterpolationFilters="sRGB"
          >
            <feImage
              href={map.url}
              x="0"
              y="0"
              width={map.width}
              height={map.height}
              preserveAspectRatio="none"
              result="map"
            />
            <feDisplacementMap
              in="SourceGraphic"
              in2="map"
              scale={scale}
              xChannelSelector="R"
              yChannelSelector="G"
              result="warped"
            />
            <feColorMatrix in="warped" type="matrix" values="1 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 1 0" result="red" />
            <feColorMatrix in="warped" type="matrix" values="0 0 0 0 0  0 1 0 0 0  0 0 0 0 0  0 0 0 1 0" result="green" />
            <feColorMatrix in="warped" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 1 0 0  0 0 0 1 0" result="blue" />
            <feOffset in="red" dx="-1.5" dy="-1.5" result="redShift" />
            <feOffset in="blue" dx="1.5" dy="1.5" result="blueShift" />
            <feBlend in="redShift" in2="green" mode="screen" result="redGreen" />
            <feBlend in="redGreen" in2="blueShift" mode="screen" result="split" />
            <feColorMatrix in="map" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 1 0 0" result="edge" />
            <feComposite in="split" in2="edge" operator="in" result="fringe" />
            <feComposite in="fringe" in2="warped" operator="over" />
          </filter>
        </svg>
      ) : null}
    </span>
  );
}
