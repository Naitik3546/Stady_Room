import type { CSSProperties, ElementType, ReactNode } from "react";

type GlassCardProps = {
  children: ReactNode;
  as?: ElementType;
  className?: string;
  /** Width of the refracting border ring in px. Defaults to --glass-ring-width (36px, 28px on phones). */
  ringWidth?: number;
  /** Corner radius in px; the inner bevel follows it. */
  radius?: number;
  "aria-label"?: string;
};

/**
 * Prism Warp liquid glass: a clear centre framed by a thick refracting ring.
 * Requires <PrismFilters /> mounted once; falls back to frosted glass where SVG backdrops are unsupported.
 */
export function GlassCard({
  children,
  as: Tag = "section",
  className = "",
  ringWidth,
  radius = 40,
  "aria-label": ariaLabel,
}: GlassCardProps) {
  const style = {
    "--glass-radius": `${radius}px`,
    ...(ringWidth ? { "--glass-ring-width": `${ringWidth}px` } : null),
    borderRadius: radius,
  } as CSSProperties;

  return (
    <Tag aria-label={ariaLabel} style={style} className={`glass-card relative isolate ${className}`}>
      <span aria-hidden="true" className="glass-ring" />
      <span aria-hidden="true" className="glass-sheen" />
      <span aria-hidden="true" className="glass-rim" />
      <div className="relative h-full min-h-0">{children}</div>
    </Tag>
  );
}
