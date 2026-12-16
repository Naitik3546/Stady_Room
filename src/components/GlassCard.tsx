import type { ReactNode } from "react";
import { PrismGlass } from "./PrismGlass";

export function GlassCard({ children }: { children: ReactNode }) {
  return (
    <section
      aria-label="Dashboard"
      className="relative isolate w-full max-w-[min(100%,76rem)] rounded-[clamp(1.25rem,3vw,2.25rem)] shadow-glass-drop lg:h-full lg:min-h-0"
    >
      <PrismGlass />
      <div className="relative lg:h-full lg:min-h-0">{children}</div>
    </section>
  );
}
