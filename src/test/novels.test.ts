import { describe, expect, it } from "vitest";
import { findNovel, novels } from "../data/novels";

const ASSET_URL = /^\/__l5e\/assets-v1\/.+\.webp$/;

describe("Story catalog", () => {
  it.each([
    ["shadow-slave", "Shadow Slave"],
    ["lord-of-the-mysteries", "Lord of the Mysteries"],
    ["berserk", "Berserk"],
    ["vinland-saga", "Vinland Saga"],
    ["vagabond", "Vagabond"],
    ["the-climber", "The Climber"],
  ])("provides a cover for %s", (slug, title) => {
    const novel = findNovel(slug);
    expect(novel?.title).toBe(title);
    expect(novel?.cover).toMatch(ASSET_URL);
  });

  it("keeps every extra artwork on a saved asset URL", () => {
    for (const novel of novels) {
      for (const src of novel.gallery) {
        expect(src).toMatch(ASSET_URL);
      }
    }
  });

  it("does not resolve an unknown story", () => {
    expect(findNovel("unknown")).toBeUndefined();
  });

  it("keeps story URLs unique", () => {
    expect(new Set(novels.map((novel) => novel.slug)).size).toBe(novels.length);
  });

  it("never shows the same picture twice in one story", () => {
    for (const novel of novels) {
      expect(new Set([novel.cover, ...novel.gallery]).size).toBe(novel.gallery.length + 1);
    }
  });
});
