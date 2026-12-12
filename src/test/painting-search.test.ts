import { describe, expect, it } from "vitest";
import { searchPaintings } from "../lib/painting-search";
import { paintings } from "../data/paintings";

describe("searchPaintings", () => {
  it("returns nothing for a blank query", () => {
    expect(searchPaintings("")).toEqual([]);
    expect(searchPaintings("   ")).toEqual([]);
  });

  it("finds every Monet by artist", () => {
    const found = searchPaintings("monet");
    expect(found).toHaveLength(6);
    expect(found.every((p) => p.artist === "Claude Monet")).toBe(true);
  });

  it("finds a painting by title words in any order", () => {
    expect(searchPaintings("rainy paris").map((p) => p.title)).toEqual(["Paris Street; Rainy Day"]);
    expect(searchPaintings("PARIS").map((p) => p.title)).toEqual(["Paris Street; Rainy Day"]);
  });

  it("finds a painting by year", () => {
    expect(searchPaintings("1876").map((p) => p.title)).toEqual(["Bal du moulin de la Galette"]);
  });

  it("needs every word to match", () => {
    expect(searchPaintings("monet rainy")).toEqual([]);
    expect(searchPaintings("zork")).toEqual([]);
  });

  it("ignores accents and never mutates the source list", () => {
    expect(searchPaintings("moulin de la galette").map((p) => p.title)).toEqual(["Bal du moulin de la Galette"]);
    expect(searchPaintings("renoir")).toHaveLength(2);
    expect(paintings).toHaveLength(21);
  });
});
