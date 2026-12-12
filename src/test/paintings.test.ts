import { describe, expect, it } from "vitest";
import { pickNext } from "../data/paintings";

describe("pickNext", () => {
  it("never repeats the last painting", () => {
    for (let last = 0; last < 10; last++) {
      for (let k = 0; k < 50; k++) expect(pickNext(10, last)).not.toBe(last);
    }
  });
});
