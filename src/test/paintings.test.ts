import { describe, expect, it } from "vitest";
import { paintings, pickNext } from "../data/paintings";

describe("pickNext", () => {
  it("includes the former novel and manga artwork in the background list", () => {
    expect(paintings[0]?.title).toBe("Lord of Shadows");
    expect(paintings.some((painting) => painting.artist === "Lord of the Mysteries")).toBe(true);
    expect(paintings.some((painting) => painting.artist === "Vagabond")).toBe(true);
  });
  it("never repeats the last painting", () => {
    for (let last = 0; last < 10; last++) {
      for (let k = 0; k < 50; k++) expect(pickNext(10, last)).not.toBe(last);
    }
  });
});
