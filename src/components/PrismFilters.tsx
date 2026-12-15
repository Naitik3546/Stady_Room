import { forwardRef } from "react";

export type PrismRefs = {
  turb: SVGFETurbulenceElement | null;
  r: SVGFEDisplacementMapElement | null;
  g: SVGFEDisplacementMapElement | null;
  b: SVGFEDisplacementMapElement | null;
};

/** SVG defs: liquid-glass refraction with per-channel (R/G/B) displacement for prism aberration. */
export const PrismFilters = forwardRef<PrismRefs>(function PrismFilters(_, ref) {
  const refs: PrismRefs = { turb: null, r: null, g: null, b: null };
  const set = () => {
    if (typeof ref === "function") ref(refs);
    else if (ref) ref.current = refs;
  };
  const channel = (c: "r" | "g" | "b", scale: number, matrix: string) => (
    <>
      <feDisplacementMap
        ref={(el) => {
          refs[c] = el;
          set();
        }}
        in="SourceGraphic"
        in2="warp"
        scale={scale}
        xChannelSelector="R"
        yChannelSelector="G"
        result={`d${c}`}
      />
      <feColorMatrix in={`d${c}`} type="matrix" values={matrix} result={`c${c}`} />
    </>
  );
  return (
    <svg aria-hidden="true" width="0" height="0" className="absolute">
      <defs>
        <filter
          id="prism-glass"
          x="-10%"
          y="-10%"
          width="120%"
          height="120%"
          colorInterpolationFilters="sRGB"
        >
          <feTurbulence
            ref={(el) => {
              refs.turb = el;
              set();
            }}
            type="fractalNoise"
            baseFrequency="0.009 0.013"
            numOctaves="2"
            seed="3"
            result="noise"
          />
          <feGaussianBlur in="noise" stdDeviation="1.5" result="warp" />
          {channel("r", 58, "1 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 1 0")}
          {channel("g", 50, "0 0 0 0 0  0 1 0 0 0  0 0 0 0 0  0 0 0 1 0")}
          {channel("b", 42, "0 0 0 0 0  0 0 0 0 0  0 0 1 0 0  0 0 0 1 0")}
          <feBlend in="cr" in2="cg" mode="screen" result="rg" />
          <feBlend in="rg" in2="cb" mode="screen" />
        </filter>
      </defs>
    </svg>
  );
});
