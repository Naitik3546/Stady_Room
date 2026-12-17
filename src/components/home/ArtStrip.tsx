import { useEffect, useState } from "react";
import { ChevronLeft, ChevronRight, Pause, Play, Shuffle } from "lucide-react";
import { quotes, type Painting } from "../../data/paintings";

const QUOTE_MS = 20_000;
const label = "shrink-0 text-[10px] font-medium uppercase tracking-[0.2em] text-ink-muted";

/** Bottom strip of the dashboard: rotating quote on the left, the one painting caption and its controls on the right. */
export function ArtStrip({
  painting,
  onPrevious,
  onNext,
  onShuffle,
}: {
  painting: Painting | null;
  onPrevious: () => void;
  onNext: () => void;
  onShuffle: () => void;
}) {
  const [index, setIndex] = useState(0);
  const [rotating, setRotating] = useState(false);

  // Decided after mount: visitors who prefer reduced motion keep the first quote.
  useEffect(() => {
    setRotating(!window.matchMedia?.("(prefers-reduced-motion: reduce)").matches);
  }, []);
  useEffect(() => {
    if (!rotating) return undefined;
    const id = setInterval(() => setIndex((n) => (n + 1) % quotes.length), QUOTE_MS);
    return () => clearInterval(id);
  }, [rotating]);

  const quote = quotes[index % quotes.length];

  return (
    <footer className="relative z-[1] flex shrink-0 flex-col gap-x-8 px-[clamp(.75rem,2.5vw,2rem)] pb-[max(.25rem,env(safe-area-inset-bottom))] md:flex-row md:items-center md:justify-between">
      <div className="grid min-w-0 grid-cols-[auto_auto_minmax(0,1fr)_auto] items-center gap-x-2 md:max-w-[52%]">
        <span className={label}>On art</span>
        <span aria-hidden="true" className="text-ink-muted">
          ·
        </span>
        <p key={index} className="quote-fade min-w-0 text-xs leading-snug sm:text-sm">
          “{quote?.text}” <span className="whitespace-nowrap text-ink-muted">— {quote?.by}</span>
        </p>
        <button
          type="button"
          onClick={() => setRotating((value) => !value)}
          aria-label={rotating ? "Pause quotes" : "Play quotes"}
          className="strip-button"
        >
          {rotating ? <Pause className="size-3.5" /> : <Play className="size-3.5" />}
        </button>
      </div>
      <div className="grid min-w-0 grid-cols-[auto_auto_minmax(0,1fr)_auto] items-center gap-x-2 md:max-w-[46%]">
        <span className={label}>Today’s painting</span>
        <span aria-hidden="true" className="text-ink-muted">
          ·
        </span>
        <p data-testid="dashboard-caption" className="min-w-0 truncate text-xs sm:text-sm">
          {painting ? (
            <>
              <span className="italic">{painting.title}</span> · {painting.artist}, {painting.year}
            </>
          ) : (
            "\u00a0"
          )}
        </p>
        <div className="flex shrink-0">
          <button
            type="button"
            aria-label="Previous painting"
            onClick={onPrevious}
            className="strip-button"
          >
            <ChevronLeft className="size-4" />
          </button>
          <button type="button" aria-label="Next painting" onClick={onNext} className="strip-button">
            <ChevronRight className="size-4" />
          </button>
          <button
            type="button"
            aria-label="Shuffle painting"
            onClick={onShuffle}
            className="strip-button"
          >
            <Shuffle className="size-3.5" />
          </button>
        </div>
      </div>
    </footer>
  );
}
