import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { paintings, paintingUrl } from "../data/paintings";
import { NEXT_PAINTING_KEY, preloadNextPainting, selectInitialPainting } from "../lib/painting-loading";

const first = paintings[0];
const second = paintings[1];
if (!first || !second) throw new Error("Two paintings are required");

class PreloadImage {
  static instances: PreloadImage[] = [];
  src = "";
  fetchPriority = "";
  onload: (() => Promise<void>) | null = null;
  onerror: (() => void) | null = null;
  decode = vi.fn().mockResolvedValue(undefined);
  constructor() { PreloadImage.instances.push(this); }
}

describe("painting refresh cache", () => {
  beforeEach(() => {
    localStorage.clear();
    PreloadImage.instances = [];
    vi.stubGlobal("Image", PreloadImage);
  });
  afterEach(() => { vi.restoreAllMocks(); vi.unstubAllGlobals(); });

  it("selects the preloadedNextPainting synchronously without starting any download", () => {
    localStorage.setItem(NEXT_PAINTING_KEY, paintingUrl(second));
    localStorage.setItem("ig-last-painting", "0");
    const selected = selectInitialPainting(() => 0);
    expect(selected).toEqual({ painting: second, cached: true });
    expect(PreloadImage.instances).toHaveLength(0);
    expect(localStorage.getItem(NEXT_PAINTING_KEY)).toBeNull();
  });

  it("randomly selects a painting on a first-ever visit", () => {
    expect(selectInitialPainting(() => 0)).toEqual({ painting: first, cached: false });
  });

  it("does not repeat the current painting even on a refresh before preload completes", () => {
    localStorage.setItem("ig-last-painting", "0");
    localStorage.setItem(NEXT_PAINTING_KEY, paintingUrl(first));
    expect(selectInitialPainting(() => 0).painting).toBe(second);
  });

  it("ignores unrecognized saved URLs", () => {
    localStorage.setItem(NEXT_PAINTING_KEY, "https://invalid.example/not-a-painting.jpg");
    expect(selectInitialPainting(() => 0)).toEqual({ painting: first, cached: false });
  });

  it("downloads a different painting and saves its URL only after decode succeeds", async () => {
    preloadNextPainting(first, () => 0);
    const image = PreloadImage.instances[0];
    if (!image) throw new Error("Preload did not start");
    expect(image.src).toBe(paintingUrl(second));
    expect(image.fetchPriority).toBe("low");
    expect(localStorage.getItem(NEXT_PAINTING_KEY)).toBeNull();
    let finishDecode: (() => void) | undefined;
    image.decode.mockImplementation(() => new Promise<void>((resolve) => { finishDecode = resolve; }));
    const finished = image.onload?.();
    expect(localStorage.getItem(NEXT_PAINTING_KEY)).toBeNull();
    finishDecode?.();
    await finished;
    expect(localStorage.getItem(NEXT_PAINTING_KEY)).toBe(paintingUrl(second));
  });

  it("does not save a failed download and tries another painting", () => {
    preloadNextPainting(first, () => 0);
    PreloadImage.instances[0]?.onerror?.();
    expect(localStorage.getItem(NEXT_PAINTING_KEY)).toBeNull();
    expect(PreloadImage.instances).toHaveLength(2);
    expect(PreloadImage.instances[1]?.src).not.toBe(paintingUrl(first));
    expect(PreloadImage.instances[1]?.src).not.toBe(paintingUrl(second));
  });

  it("continues displaying paintings when localStorage is blocked", async () => {
    vi.spyOn(Storage.prototype, "getItem").mockImplementation(() => { throw new Error("Blocked"); });
    vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => { throw new Error("Blocked"); });
    vi.spyOn(Storage.prototype, "removeItem").mockImplementation(() => { throw new Error("Blocked"); });
    expect(selectInitialPainting(() => 0).painting).toBe(first);
    preloadNextPainting(first, () => 0);
    await expect(PreloadImage.instances[0]?.onload?.()).resolves.toBeUndefined();
  });
});

describe("sized painting assets", () => {
  it("provides all 21 original paintings as 1920px WebP images below 300 KB", () => {
    const pointers = import.meta.glob<{ size: number; content_type: string; original_filename: string }>("../assets/paintings/*.asset.json", { eager: true, import: "default" });
    expect(paintings).toHaveLength(29);
    expect(Object.values(pointers)).toHaveLength(21);
    for (const pointer of Object.values(pointers)) {
      expect(pointer.size).toBeLessThan(300000);
      expect(pointer.content_type).toBe("image/webp");
      expect(pointer.original_filename).toContain("-1920.webp");
    }
  });
});