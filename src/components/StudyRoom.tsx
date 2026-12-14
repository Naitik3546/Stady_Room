import { useEffect, useRef, useState } from "react";
import { ArrowLeft, Pause, Play, Quote, Image as ImageIcon } from "lucide-react";
import { BackgroundPainting } from "./BackgroundPainting";
import { GlassCard } from "./GlassCard";
import { PaintingSearch } from "./PaintingSearch";
import { Clock } from "./Clock";
import { quotes, type Painting } from "../data/paintings";
import { selectInitialPainting, scheduleNextPainting } from "../lib/painting-loading";

const focusRing = "outline-hidden focus-visible:ring-2 focus-visible:ring-glass-foreground focus-visible:ring-offset-2 focus-visible:ring-offset-black/40";

const COVER_MS = 900; // full-width glass sweeps in from the right
const SETTLE_MS = 800; // glass settles onto the left 55%
type Phase = "off" | "cover" | "settled";

/** Landing and dashboard share one painting state; only "Start Studying"/"Explore Tools" enter the dashboard. */
export function StudyRoom() {
  const [painting, setPainting] = useState<Painting | null>(null);
  const [cached, setCached] = useState(false);
  const [phase, setPhase] = useState<Phase>("off");
  const [ready, setReady] = useState(false);
  const [entered, setEntered] = useState(false);
  const [interacted, setInteracted] = useState(false);
  const landingHeading = useRef<HTMLHeadingElement>(null);
  const dashHeading = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    const initial = selectInitialPainting();
    setPainting(initial.painting);
    setCached(initial.cached);
    if (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) {
      setPhase("settled");
      setReady(true);
      return undefined;
    }
    const wide = window.matchMedia?.("(min-width: 768px)").matches ?? true;
    const raf = requestAnimationFrame(() => setPhase("cover"));
    const t1 = setTimeout(() => setPhase("settled"), COVER_MS);
    const t2 = setTimeout(() => setReady(true), wide ? COVER_MS + SETTLE_MS : COVER_MS);
    return () => { cancelAnimationFrame(raf); clearTimeout(t1); clearTimeout(t2); };
  }, []);

  useEffect(() => {
    if (painting) return scheduleNextPainting(painting);
    return undefined;
  }, [painting]);

  useEffect(() => {
    if (!interacted) return;
    (entered ? dashHeading : landingHeading).current?.focus({ preventScroll: true });
  }, [entered, interacted]);

  const go = (next: boolean) => { setInteracted(true); setEntered(next); };
  const showPainting = (next: Painting) => { setCached(false); setPainting(next); };

  const fade = (i: number) => ({ animationDelay: `${i * 80}ms` });

  return (
    <main className="fixed inset-0 h-dvh w-full overflow-hidden font-sans">
      <BackgroundPainting painting={painting} cached={cached} />

      <section
        aria-label="Study Room introduction"
        data-testid="landing"
        aria-hidden={entered}
        inert={entered}
        data-state={entered ? "away" : "here"}
        data-phase={phase}
        className="study-panel fluted-glass absolute inset-0 text-glass-foreground"
      >
        <span aria-hidden="true" className="study-edge pointer-events-none absolute inset-y-0 left-[55%] hidden w-px md:block" />
        <div className="study-content relative flex h-full w-full flex-col overflow-y-auto px-6 py-6 md:w-[55%] md:px-12 md:py-8">
        {ready && (
          <>
            <header className="study-fade flex flex-wrap items-center justify-between gap-x-6 gap-y-2" style={fade(0)}>
              <p className="font-display text-xl uppercase tracking-[0.3em]">Study Room</p>
              <nav aria-label="Primary" className="flex items-center gap-1 text-sm text-glass-foreground/85">
                <button type="button" onClick={() => go(true)} className={`min-h-11 rounded-full px-3 hover:text-glass-foreground ${focusRing}`}>Features</button>
                <button type="button" onClick={() => go(true)} className={`min-h-11 rounded-full px-3 hover:text-glass-foreground ${focusRing}`}>Library</button>
                <button type="button" onClick={() => go(true)} className={`min-h-11 rounded-full px-3 hover:text-glass-foreground ${focusRing}`}>Tools</button>
              </nav>
            </header>

            <div className="flex flex-1 flex-col justify-center py-10">
              <h1 ref={landingHeading} tabIndex={-1} className="study-fade max-w-xl font-display text-[clamp(2.5rem,5vw,4.25rem)] leading-[1.05] outline-hidden" style={fade(1)}>
                A quiet sanctuary for deep study.
              </h1>
              <p className="study-fade mt-6 max-w-lg text-lg text-glass-foreground/90" style={fade(2)}>
                Tactile focus tools, Pomodoro pacing, and classical fine art backdrops—built for students and thinkers.
              </p>
              <div className="study-fade mt-8 flex flex-wrap gap-3" style={fade(3)}>
                <button type="button" onClick={() => go(true)} className={`pill-ivory min-h-12 rounded-full px-7 font-medium text-shadow-none ${focusRing}`}>
                  Start Studying
                </button>
                <button type="button" onClick={() => go(true)} className={`pill-frost min-h-12 rounded-full px-7 ${focusRing}`}>
                  Explore Tools
                </button>
              </div>
            </div>

            <footer className="study-fade space-y-3" style={fade(4)}>
              <p className="font-display text-xl italic">“True study is a quiet dialogue.” <span className="not-italic text-base text-glass-foreground/85">— Seneca</span></p>
              <p className="text-sm tracking-wide text-glass-foreground/85">• 25m Timer • Ambient Sounds • Art Archive</p>
              <p className="text-xs text-glass-foreground/75">Fluted Glass No. 2 · Impressionist Series No. 21</p>
            </footer>
          </>
        )}
        </div>
      </section>

      <div
        data-testid="dashboard"
        aria-hidden={!entered}
        inert={!entered}
        className={`study-dashboard absolute inset-0 overflow-y-auto transition-[opacity,transform] duration-[850ms] ease-[cubic-bezier(0.22,1,0.36,1)] ${entered ? "scale-100 opacity-100" : "pointer-events-none scale-95 opacity-0"}`}
      >
        <div className="flex min-h-full items-center justify-center px-4 py-20">
          <h1 ref={dashHeading} tabIndex={-1} className="sr-only">Study dashboard</h1>
          <GlassCard>
            <Clock />
            <div className="mt-8"><PaintingSearch onSelect={showPainting} /></div>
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
        </div>
        <button
          type="button"
          onClick={() => go(false)}
          className={`pill-frost fixed left-4 top-4 inline-flex min-h-11 items-center gap-2 rounded-full px-4 text-sm text-glass-foreground text-shadow-glass ${focusRing}`}
        >
          <ArrowLeft className="size-4" aria-hidden="true" /> Overview
        </button>
      </div>

      {painting && (
        <p data-testid="painting-caption" className="pointer-events-none fixed bottom-3 right-4 max-w-[80vw] text-right text-xs text-white/75 text-shadow-glass">
          <span className="italic">{painting.title}</span> · {painting.artist}, {painting.year}
        </p>
      )}
    </main>
  );
}

function QuoteWidget() {
  const [i, setI] = useState(0);
  const [playing, setPlaying] = useState(false);
  useEffect(() => { setPlaying(!window.matchMedia("(prefers-reduced-motion: reduce)").matches); }, []);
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
      <blockquote aria-live="polite" className="mt-1 font-display text-xl leading-snug">“{q?.text}”</blockquote>
      <figcaption className="text-sm opacity-90">— {q?.by}</figcaption>
    </figure>
  );
}
