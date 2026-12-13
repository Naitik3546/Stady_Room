import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { Pause, Play, Quote, BookOpen, Image as ImageIcon } from "lucide-react";
import { Button } from "../components/ui/button";
import { BackgroundPainting } from "../components/BackgroundPainting";
import { GlassCard } from "../components/GlassCard";
import { PaintingSearch } from "../components/PaintingSearch";
import { Clock } from "../components/Clock";
import { quotes, type Painting } from "../data/paintings";
import { selectInitialPainting, scheduleNextPainting } from "../lib/painting-loading";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Impressionist Glass — a clock framed in liquid glass" },
      { name: "description", content: "A minimalist clock dashboard over a random Impressionist masterpiece, framed in prismatic liquid glass." },
      { property: "og:title", content: "Impressionist Glass" },
      { property: "og:description", content: "A minimalist clock over Impressionist masterpieces, framed in prismatic liquid glass." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Index,
});

function Index() {
  const [painting, setPainting] = useState<Painting | null>(null);
  const [cached, setCached] = useState(false);

  useEffect(() => {
    const initial = selectInitialPainting();
    setPainting(initial.painting);
    setCached(initial.cached);
  }, []);

  useEffect(() => {
    if (painting) return scheduleNextPainting(painting);
    return undefined;
  }, [painting]);

  const showPainting = (next: Painting) => {
    setCached(false);
    setPainting(next);
  };

  return (
    <main className="relative flex min-h-dvh w-full items-center justify-center overflow-x-hidden px-4 py-16 font-sans">
      <BackgroundPainting painting={painting} cached={cached} />
      <h1 className="sr-only">Impressionist Glass</h1>
      <GlassCard>
        <Clock />
        <div className="mt-8">
          <PaintingSearch onSelect={showPainting} />
        </div>
        <div className="mt-10 grid gap-4 sm:grid-cols-2">
          <QuoteWidget />
          <div className="min-w-0 text-glass-foreground text-shadow-glass">
            <p className="flex items-center gap-2 text-xs uppercase tracking-[0.2em] opacity-90">
              <ImageIcon className="size-4 shrink-0" aria-hidden="true" /> Today's painting
            </p>
            <p className="mt-2 font-display text-xl italic leading-snug">{painting?.title ?? "\u00a0"}</p>
            <p className="text-sm opacity-90">{painting ? `${painting.artist}, ${painting.year}` : "\u00a0"}</p>
          </div>
        </div>
      </GlassCard>
      <Button asChild variant="ghost" className="fixed right-4 top-4 min-h-11 rounded-full border border-glass-foreground/40 bg-glass-panel/70 px-4 text-glass-foreground text-shadow-glass backdrop-blur-sm hover:bg-glass-panel hover:text-glass-foreground focus-visible:ring-glass-foreground">
        <Link to="/novels"><BookOpen aria-hidden="true" /> Novels &amp; manga</Link>
      </Button>
      {painting && (
        <p className="fixed bottom-3 left-4 max-w-[80vw] text-xs text-glass-foreground text-shadow-glass">
          {painting.artist} · <span className="italic">{painting.title}</span> · {painting.year}
        </p>
      )}
    </main>
  );
}

function QuoteWidget() {
  const [i, setI] = useState(0);
  const [playing, setPlaying] = useState(false);

  useEffect(() => {
    setPlaying(!window.matchMedia("(prefers-reduced-motion: reduce)").matches);
  }, []);
  useEffect(() => {
    if (!playing) return;
    const id = setInterval(() => setI((n) => (n + 1) % quotes.length), 12000);
    return () => clearInterval(id);
  }, [playing]);

  const q = quotes[i] ?? quotes[0];
  return (
    <figure className="min-w-0 text-glass-foreground text-shadow-glass">
      <div className="flex items-center justify-between gap-2">
        <p className="flex items-center gap-2 text-xs uppercase tracking-[0.2em] opacity-90">
          <Quote className="size-4 shrink-0" aria-hidden="true" /> On art
        </p>
        <button
          type="button"
          onClick={() => setPlaying((p) => !p)}
          aria-label={playing ? "Pause quote rotation" : "Play quote rotation"}
          className="-my-3 inline-flex size-11 shrink-0 items-center justify-center rounded-full outline-hidden transition-colors hover:bg-glass-foreground/15 focus-visible:ring-2 focus-visible:ring-glass-foreground"
        >
          {playing ? <Pause className="size-4" /> : <Play className="size-4" />}
        </button>
      </div>
      <blockquote aria-live="polite" className="mt-1 font-display text-xl leading-snug">
        “{q?.text}”
      </blockquote>
      <figcaption className="text-sm opacity-90">— {q?.by}</figcaption>
    </figure>
  );
}
