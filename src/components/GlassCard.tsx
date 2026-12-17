import { useEffect, useRef, useState, type ReactNode } from "react";
import { PrismFilters, type PrismRefs } from "./PrismFilters";

const BASE = { r: 46, g: 42, b: 38 };

/** `fit` sizes the card to its content, capped at the parent's height, and scrolls inside the frame. */
export function GlassCard({ children, fit = false }: { children: ReactNode; fit?: boolean }) {
  const refs = useRef<PrismRefs | null>(null);
  const [svgGlass, setSvgGlass] = useState(false);

  useEffect(() => {
    // Only Chromium renders url() inside backdrop-filter.
    const ua = navigator.userAgent;
    const chromium = /Chrome|Chromium|Edg\//.test(ua) && !/Firefox|FxiOS|CriOS.*Safari\/6/.test(ua);
    setSvgGlass(chromium && CSS.supports("backdrop-filter", "url(#prism-warp)"));
  }, []);

  useEffect(() => {
    if (!svgGlass) return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduce) return;
    let raf = 0;
    let last = 0;
    let target = 0;
    let current = 0;
    const onMove = (e: PointerEvent) => {
      const dx = e.clientX / window.innerWidth - 0.5;
      const dy = e.clientY / window.innerHeight - 0.5;
      target = Math.min(1, Math.hypot(dx, dy) * 2);
    };
    const tick = (t: number) => {
      raf = requestAnimationFrame(tick);
      if (t - last < 33) return; // ~30fps throttle
      last = t;
      current += (target - current) * 0.08;
      const r = refs.current;
      if (!r) return;
      const s = t / 1000;
      const fx = 0.006 + Math.sin(s * 0.25) * 0.001;
      const fy = 0.009 + Math.cos(s * 0.2) * 0.001;
      r.turb?.setAttribute("baseFrequency", `${fx.toFixed(5)} ${fy.toFixed(5)}`);
      const k = 1 + current * 0.08;
      r.r?.setAttribute("scale", String(BASE.r * k));
      r.g?.setAttribute("scale", String(BASE.g * k));
      r.b?.setAttribute("scale", String(BASE.b * k));
    };
    window.addEventListener("pointermove", onMove, { passive: true });
    raf = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("pointermove", onMove);
    };
  }, [svgGlass]);

  return (
    <section
      aria-label="Dashboard"
      className={`${svgGlass ? "prism-on " : ""}relative w-full rounded-[clamp(1.25rem,3vw,2.25rem)] shadow-glass-drop ${fit ? "flex max-h-full flex-col" : "max-w-[min(100%,76rem)] lg:h-full lg:min-h-0"}`}
    >
      <PrismFilters ref={refs} />
      {/* Border ring: masked to the frame only, center stays clear */}
      <div
        aria-hidden="true"
        className={`glass-ring ${svgGlass ? "glass-ring-prism" : "glass-ring-frost"}`}
      />
      <div aria-hidden="true" className="glass-rim" />
      <div
        className={
          fit
            ? "relative m-(--glass-ring-width) min-h-0 overflow-y-auto rounded-[calc(40px-var(--glass-ring-width))]"
            : "relative lg:h-full lg:min-h-0"
        }
      >
        {children}
      </div>
    </section>
  );
}
