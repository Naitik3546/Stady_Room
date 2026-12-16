import { useEffect, useRef } from "react";

export const PRISM_FILTER_ID = "prism-warp";

const BASE_FREQUENCY = 0.0085;
const BASE_SCALE = 26;
/** Red bends least, blue most, so colours split along the curved edge. */
const CHANNEL_SPREAD = [1, 1.14, 1.28] as const;
const FRAME_INTERVAL = 1000 / 30;

/** Only Chromium renders an SVG url() inside backdrop-filter; CSS.supports reports it unreliably elsewhere. */
function supportsSvgBackdrop() {
  const ua = navigator.userAgent;
  const chromium = /Chrome\/|Chromium\/|Edg\//.test(ua) && !/Firefox|FxiOS|CriOS/.test(ua);
  return chromium && CSS.supports("backdrop-filter", `url(#${PRISM_FILTER_ID})`);
}

/**
 * Mount once near the app root. Defines the shared `#prism-warp` refraction filter, animates its
 * turbulence, and publishes the pointer position as `--glass-px` / `--glass-py` for edge highlights.
 * Sets `data-prism="svg"` on <html> when the browser can render it, otherwise surfaces use frosted glass.
 */
export function PrismFilters() {
  const turbulence = useRef<SVGFETurbulenceElement>(null);
  const passes = useRef<(SVGFEDisplacementMapElement | null)[]>([]);

  useEffect(() => {
    const root = document.documentElement;
    if (supportsSvgBackdrop()) root.dataset["prism"] = "svg";

    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    let frame = 0;
    let lastPaint = 0;
    const target = { x: 0.5, y: 0.3 };
    const current = { x: 0.5, y: 0.3, energy: 0 };
    let energyTarget = 0;

    const applyScale = (scale: number) => {
      passes.current.forEach((pass, i) => {
        pass?.setAttribute("scale", (scale * (CHANNEL_SPREAD[i] ?? 1)).toFixed(2));
      });
    };

    const publishPointer = () => {
      root.style.setProperty("--glass-px", `${(current.x * 100).toFixed(2)}%`);
      root.style.setProperty("--glass-py", `${(current.y * 100).toFixed(2)}%`);
    };

    const tick = (now: number) => {
      frame = requestAnimationFrame(tick);
      if (now - lastPaint < FRAME_INTERVAL) return;
      lastPaint = now;

      current.x += (target.x - current.x) * 0.08;
      current.y += (target.y - current.y) * 0.08;
      current.energy += (energyTarget - current.energy) * 0.06;
      energyTarget *= 0.94;

      const t = now / 1000;
      const drift = Math.sin(t * 0.21) * 0.0011 + Math.sin(t * 0.13 + 1.7) * 0.0007;
      turbulence.current?.setAttribute(
        "baseFrequency",
        `${(BASE_FREQUENCY + drift).toFixed(5)} ${(BASE_FREQUENCY * 1.3 - drift).toFixed(5)}`,
      );
      applyScale(BASE_SCALE + current.energy * 14 + (current.x - 0.5) * 6);
      publishPointer();
    };

    const onPointer = (event: PointerEvent) => {
      const nx = event.clientX / window.innerWidth;
      const ny = event.clientY / window.innerHeight;
      energyTarget = Math.min(1, energyTarget + Math.hypot(nx - target.x, ny - target.y) * 4);
      target.x = nx;
      target.y = ny;
    };

    const start = () => {
      stop();
      if (motion.matches) {
        turbulence.current?.setAttribute("baseFrequency", `${BASE_FREQUENCY} ${BASE_FREQUENCY * 1.3}`);
        applyScale(BASE_SCALE);
        publishPointer();
        return;
      }
      window.addEventListener("pointermove", onPointer, { passive: true });
      frame = requestAnimationFrame(tick);
    };

    const stop = () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("pointermove", onPointer);
    };

    start();
    motion.addEventListener("change", start);
    return () => {
      stop();
      motion.removeEventListener("change", start);
      delete root.dataset["prism"];
    };
  }, []);

  const channels = [
    { name: "red", matrix: "1 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 1 0" },
    { name: "green", matrix: "0 0 0 0 0  0 1 0 0 0  0 0 0 0 0  0 0 0 1 0" },
    { name: "blue", matrix: "0 0 0 0 0  0 0 0 0 0  0 0 1 0 0  0 0 0 1 0" },
  ];

  return (
    <svg aria-hidden="true" focusable="false" width="0" height="0" className="pointer-events-none absolute">
      <defs>
        <filter id={PRISM_FILTER_ID} x="-5%" y="-5%" width="110%" height="110%" colorInterpolationFilters="sRGB">
          <feTurbulence
            ref={turbulence}
            type="fractalNoise"
            baseFrequency={`${BASE_FREQUENCY} ${BASE_FREQUENCY * 1.3}`}
            numOctaves={2}
            seed={7}
            result="noise"
          />
          {channels.map((channel, i) => (
            <feDisplacementMap
              key={channel.name}
              ref={(el) => {
                passes.current[i] = el;
              }}
              in="SourceGraphic"
              in2="noise"
              scale={BASE_SCALE * (CHANNEL_SPREAD[i] ?? 1)}
              xChannelSelector="R"
              yChannelSelector="G"
              result={`${channel.name}Warp`}
            />
          ))}
          {channels.map((channel) => (
            <feColorMatrix
              key={channel.name}
              in={`${channel.name}Warp`}
              type="matrix"
              values={channel.matrix}
              result={channel.name}
            />
          ))}
          <feBlend in="red" in2="green" mode="screen" result="redGreen" />
          <feBlend in="redGreen" in2="blue" mode="screen" />
        </filter>
      </defs>
    </svg>
  );
}
