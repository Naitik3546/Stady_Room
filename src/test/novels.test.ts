import { describe, expect, it } from "vitest";
import { findNovel, novels } from "../data/novels";

describe("Story catalog", () => {
  it.each([
    ["shadow-slave", "Shadow Slave"],
    ["lord-of-the-mysteries", "Lord of the Mysteries"],
    ["berserk", "Berserk"],
    ["vinland-saga", "Vinland Saga"],
    ["vagabond", "Vagabond"],
  ])("provides a cover for %s", (slug, title) => {
    const novel = findNovel(slug);
    expect(novel?.title).toBe(title);
    expect(novel?.cover).toMatch(/^\/__l5e\/assets-v1\/.+\.webp$/);
  });

  it("does not resolve an unknown story", () => {
    expect(findNovel("unknown")).toBeUndefined();
  });

  it("keeps story URLs unique", () => {
    expect(new Set(novels.map((novel) => novel.slug)).size).toBe(novels.length);
  });
});