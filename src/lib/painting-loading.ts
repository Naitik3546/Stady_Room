import { paintings, paintingUrl, pickNext, type Painting } from "../data/paintings";

export const NEXT_PAINTING_KEY = "preloadedNextPainting";
const LAST_PAINTING_KEY = "ig-last-painting";

function read(key: string): string | null {
  try { return localStorage.getItem(key); } catch { return null; }
}

/** Bright, high-detail startup artwork so the glass refraction is visible right away. */
const STARTUP_PAINTING = "The Poppy Field";

/** Synchronous selection, invoked after hydration without waiting for a download. */
export function selectInitialPainting(rand: () => number = Math.random) {
  const startup = paintings.findIndex((painting) => painting.title === STARTUP_PAINTING);
  if (startup >= 0) {
    try { localStorage.setItem(LAST_PAINTING_KEY, String(startup)); } catch {}
    return { painting: paintings[startup] ?? null, cached: false };
  }
  const saved = read(NEXT_PAINTING_KEY);
  const previous = read(LAST_PAINTING_KEY);
  const last = previous === null ? null : Number(previous);
  const cachedIndex = paintings.findIndex((painting) => paintingUrl(painting) === saved);
  const cached = cachedIndex >= 0 && cachedIndex !== last;
  const index = cached ? cachedIndex : pickNext(paintings.length, last, rand);
  try { localStorage.removeItem(NEXT_PAINTING_KEY); } catch {}
  try { localStorage.setItem(LAST_PAINTING_KEY, String(index)); } catch {}
  return { painting: paintings[index] ?? null, cached };
}

/** Only persist fully downloaded, decoded images. Never change the visible painting. */
export function preloadNextPainting(current: Painting, rand: () => number = Math.random) {
  let cancelled = false;
  let image: HTMLImageElement | null = null;
  const remaining = paintings.filter((painting) => painting !== current);
  const download = () => {
    if (cancelled || remaining.length === 0) return;
    const [next] = remaining.splice(pickNext(remaining.length, null, rand), 1);
    if (!next) return;
    const url = paintingUrl(next);
    image = new Image();
    image.fetchPriority = "low";
    image.onload = async () => {
      const loadedImage = image;
      if (!loadedImage || cancelled) return;
      try {
        await loadedImage.decode();
        if (!cancelled) {
          try { localStorage.setItem(NEXT_PAINTING_KEY, url); } catch {}
        }
      } catch { download(); }
    };
    image.onerror = download;
    image.src = url;
  };
  download();
  return () => {
    cancelled = true;
    if (image) { image.onload = null; image.onerror = null; }
  };
}

export function scheduleNextPainting(current: Painting) {
  let cancelled = false;
  let idle: number | undefined;
  let timer: ReturnType<typeof setTimeout> | undefined;
  let stopDownload: (() => void) | undefined;
  const start = () => { if (!cancelled) stopDownload = preloadNextPainting(current); };
  const schedule = () => {
    if ("requestIdleCallback" in window) {
      idle = window.requestIdleCallback(start, { timeout: 2000 });
    } else { timer = setTimeout(start, 0); }
  };
  if (document.readyState === "complete") schedule();
  else window.addEventListener("load", schedule, { once: true });
  return () => {
    cancelled = true;
    window.removeEventListener("load", schedule);
    if (idle !== undefined) window.cancelIdleCallback(idle);
    if (timer !== undefined) clearTimeout(timer);
    stopDownload?.();
  };
}
