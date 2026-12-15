import { useEffect, useRef, useState } from "react";
import { ArrowLeft, Image as ImageIcon, ImageUp, SlidersHorizontal, X } from "lucide-react";
import { BackgroundPainting } from "./BackgroundPainting";
import { GlassCard } from "./GlassCard";
import { DashboardExperience } from "./home/DashboardExperience";
import { paintings, type Painting, pickNext } from "../data/paintings";
import { selectInitialPainting, scheduleNextPainting } from "../lib/painting-loading";

const focusRing =
  "outline-hidden focus-visible:ring-2 focus-visible:ring-glass-foreground focus-visible:ring-offset-2 focus-visible:ring-offset-black/40";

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
  const [controlsOpen, setControlsOpen] = useState(false);
  const [brightness, setBrightness] = useState(100);
  const [blur, setBlur] = useState(0);
  const [overlay, setOverlay] = useState(0);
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
    return () => {
      cancelAnimationFrame(raf);
      clearTimeout(t1);
      clearTimeout(t2);
    };
  }, []);

  useEffect(() => {
    if (painting) return scheduleNextPainting(painting);
    return undefined;
  }, [painting]);

  useEffect(() => {
    if (!interacted) return;
    (entered ? dashHeading : landingHeading).current?.focus({ preventScroll: true });
  }, [entered, interacted]);

  const go = (next: boolean) => {
    setInteracted(true);
    setEntered(next);
  };
  const showPainting = (next: Painting) => {
    setCached(false);
    setPainting(next);
  };
  const stepPainting = (direction: number) => {
    if (!painting) return;
    const index = paintings.findIndex((item) => item.url === painting.url);
    showPainting(
      paintings[(index + direction + paintings.length) % paintings.length] ?? paintings[0]!,
    );
  };
  const shufflePainting = () => {
    if (!paintings.length) return;
    const currentIndex = painting ? paintings.findIndex((item) => item.url === painting.url) : null;
    showPainting(paintings[pickNext(paintings.length, currentIndex)]!);
  };
  const uploadWallpaper = (file?: File) => {
    if (!file || !file.type.startsWith("image/")) return;
    showPainting({
      title: file.name.replace(/\.[^.]+$/, ""),
      artist: "Custom wallpaper",
      year: "Uploaded image",
      file: "custom-wallpaper",
      url: URL.createObjectURL(file),
    });
  };

  const fade = (i: number) => ({ animationDelay: `${i * 80}ms` });

  return (
    <main className="fixed inset-0 h-dvh w-full overflow-hidden font-sans">
      <BackgroundPainting
        painting={painting}
        cached={cached}
        brightness={brightness}
        blur={blur}
        overlay={overlay}
      />

      <section
        aria-label="Study Room introduction"
        data-testid="landing"
        aria-hidden={entered}
        inert={entered}
        data-state={entered ? "away" : "here"}
        data-phase={phase}
        className="study-panel fluted-glass absolute inset-0 text-glass-foreground"
      >
        <span
          aria-hidden="true"
          className="study-edge pointer-events-none absolute inset-y-0 left-[55%] hidden w-px md:block"
        />
        <div className="study-content relative flex h-full w-full flex-col overflow-y-auto px-6 py-6 md:w-[55%] md:px-12 md:py-8">
          {ready && (
            <>
              <header
                className="study-fade flex flex-wrap items-center justify-between gap-x-6 gap-y-2"
                style={fade(0)}
              >
                <p className="font-display text-xl uppercase tracking-[0.3em]">Study Room</p>
                <nav
                  aria-label="Primary"
                  className="flex items-center gap-1 text-sm text-glass-foreground/85"
                >
                  <button
                    type="button"
                    onClick={() => go(true)}
                    className={`min-h-11 rounded-full px-3 hover:text-glass-foreground ${focusRing}`}
                  >
                    Features
                  </button>
                  <button
                    type="button"
                    onClick={() => go(true)}
                    className={`min-h-11 rounded-full px-3 hover:text-glass-foreground ${focusRing}`}
                  >
                    Library
                  </button>
                  <button
                    type="button"
                    onClick={() => go(true)}
                    className={`min-h-11 rounded-full px-3 hover:text-glass-foreground ${focusRing}`}
                  >
                    Tools
                  </button>
                </nav>
              </header>

              <div className="flex flex-1 flex-col justify-center py-10">
                <h1
                  ref={landingHeading}
                  tabIndex={-1}
                  className="study-fade max-w-xl font-display text-[clamp(2.5rem,5vw,4.25rem)] leading-[1.05] outline-hidden"
                  style={fade(1)}
                >
                  A quiet sanctuary for deep study.
                </h1>
                <p
                  className="study-fade mt-6 max-w-lg text-lg text-glass-foreground/90"
                  style={fade(2)}
                >
                  Tactile focus tools, Pomodoro pacing, and classical fine art backdrops—built for
                  students and thinkers.
                </p>
                <div className="study-fade mt-8 flex flex-wrap gap-3" style={fade(3)}>
                  <button
                    type="button"
                    onClick={() => go(true)}
                    className={`pill-ivory min-h-12 rounded-full px-7 font-medium text-shadow-none ${focusRing}`}
                  >
                    Start Studying
                  </button>
                  <button
                    type="button"
                    onClick={() => go(true)}
                    className={`pill-frost min-h-12 rounded-full px-7 ${focusRing}`}
                  >
                    Explore Tools
                  </button>
                </div>
              </div>

              <footer className="study-fade space-y-3" style={fade(4)}>
                <p className="font-display text-xl italic">
                  “True study is a quiet dialogue.”{" "}
                  <span className="not-italic text-base text-glass-foreground/85">— Seneca</span>
                </p>
                <p className="text-sm tracking-wide text-glass-foreground/85">
                  • 25m Timer • Ambient Sounds • Art Archive
                </p>
                <p className="text-xs text-glass-foreground/75">
                  Fluted Glass No. 2 · Impressionist Series No. 21
                </p>
              </footer>
            </>
          )}
        </div>
      </section>

      <div
        data-testid="dashboard"
        aria-hidden={!entered}
        inert={!entered}
        className={`study-dashboard absolute inset-0 h-dvh scroll-smooth overflow-x-hidden overflow-y-auto overscroll-contain transition-[opacity,transform] duration-[850ms] ease-[cubic-bezier(0.22,1,0.36,1)] lg:overflow-hidden ${entered ? "scale-100 opacity-100" : "pointer-events-none scale-95 opacity-0"}`}
      >
        <div className="flex min-h-full items-start justify-center px-[clamp(.75rem,3vw,2.5rem)] py-[clamp(1rem,3vh,2rem)] lg:h-full lg:min-h-0 lg:items-center lg:py-[clamp(.5rem,1.5vh,1rem)]">
          <h1 ref={dashHeading} tabIndex={-1} className="sr-only">
            Study dashboard
          </h1>
          <GlassCard>
            <DashboardExperience
              painting={painting}
              onSelectPainting={showPainting}
              onPrevious={() => stepPainting(-1)}
              onNext={() => stepPainting(1)}
              onShuffle={shufflePainting}
            />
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
        <p
          data-testid="painting-caption"
          className="pointer-events-none fixed bottom-3 left-4 max-w-[80vw] text-xs text-white/75 text-shadow-glass"
        >
          <span className="italic">{painting.title}</span> · {painting.artist} · {painting.year}
        </p>
      )}
      <div className="fixed right-4 top-4 z-20">
        <button
          type="button"
          onClick={() => setControlsOpen((open) => !open)}
          aria-expanded={controlsOpen}
          aria-label="Wallpaper controls"
          className="flex size-11 items-center justify-center rounded-full border border-white/40 bg-black/25 text-white shadow-lg backdrop-blur-xl transition hover:bg-black/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
        >
          {controlsOpen ? <X className="size-4" /> : <SlidersHorizontal className="size-4" />}
        </button>
        {controlsOpen && (
          <section
            aria-label="Wallpaper controls"
            className="mt-2 w-72 rounded-2xl border border-white/70 bg-white/90 p-4 text-sm text-stone-800 shadow-2xl backdrop-blur-2xl"
          >
            <div className="mb-3 flex items-center gap-2 font-medium">
              <ImageUp className="size-4" /> Artwork & backdrop
            </div>
            <div className="grid grid-cols-3 gap-2">
              <button
                type="button"
                onClick={() => stepPainting(-1)}
                className="rounded-lg border border-stone-900/10 px-2 py-2 hover:bg-stone-100"
              >
                Previous
              </button>
              <button
                type="button"
                onClick={shufflePainting}
                className="rounded-lg border border-stone-900/10 px-2 py-2 hover:bg-stone-100"
              >
                Shuffle
              </button>
              <button
                type="button"
                onClick={() => stepPainting(1)}
                className="rounded-lg border border-stone-900/10 px-2 py-2 hover:bg-stone-100"
              >
                Next
              </button>
            </div>
            <label className="mt-3 block">
              Brightness <span className="float-right">{brightness}%</span>
              <input
                type="range"
                min="40"
                max="140"
                value={brightness}
                onChange={(e) => setBrightness(Number(e.target.value))}
                className="mt-1 w-full accent-stone-700"
              />
            </label>
            <label className="mt-3 block">
              Blur <span className="float-right">{blur}px</span>
              <input
                type="range"
                min="0"
                max="12"
                value={blur}
                onChange={(e) => setBlur(Number(e.target.value))}
                className="mt-1 w-full accent-stone-700"
              />
            </label>
            <label className="mt-3 block">
              Overlay <span className="float-right">{overlay}%</span>
              <input
                type="range"
                min="0"
                max="60"
                value={overlay}
                onChange={(e) => setOverlay(Number(e.target.value))}
                className="mt-1 w-full accent-stone-700"
              />
            </label>
            <label className="mt-4 flex min-h-11 cursor-pointer items-center justify-center gap-2 rounded-xl border border-stone-900/15 hover:bg-stone-100">
              <ImageIcon className="size-4" /> Upload wallpaper
              <input
                type="file"
                accept="image/*"
                className="sr-only"
                onChange={(e) => uploadWallpaper(e.currentTarget.files?.[0])}
              />
            </label>
          </section>
        )}
      </div>
    </main>
  );
}
