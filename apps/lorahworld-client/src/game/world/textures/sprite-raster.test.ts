import { describe, expect, it } from "bun:test";
import { markSpriteRows, overlaySpriteRows, rasterizeSprite } from "./sprite-raster";

describe("rasterizeSprite", () => {
  it("paints palette keys and leaves dots transparent", () => {
    const image = rasterizeSprite(["a.", ".a"], { a: [1, 2, 3, 255] });
    expect(Array.from(image.data)).toEqual([1, 2, 3, 255, 0, 0, 0, 0, 0, 0, 0, 0, 1, 2, 3, 255]);
  });

  it("refuses an unknown key or a ragged row", () => {
    expect(() => rasterizeSprite(["ab"], { a: [0, 0, 0, 255] })).toThrow();
    expect(() => rasterizeSprite(["aa", "a"], { a: [0, 0, 0, 255] })).toThrow();
  });
});

describe("overlaySpriteRows", () => {
  const base = ["aaaa", "aaaa", "aaaa"];

  it("lays the overlay's keys over the base, dots letting it show through", () => {
    expect(overlaySpriteRows(base, ["b.b.", ".bb."])).toEqual(["baba", "abba", "aaaa"]);
  });

  it("places a smaller stamp at a row and column", () => {
    expect(overlaySpriteRows(base, ["bc", "d."], 1, 2)).toEqual(["aaaa", "aabc", "aada"]);
  });

  it("leaves the base as it was", () => {
    overlaySpriteRows(base, ["bbbb"]);
    expect(base).toEqual(["aaaa", "aaaa", "aaaa"]);
  });

  it("refuses an overlay that runs off the sprite", () => {
    expect(() => overlaySpriteRows(base, ["b", "b", "b", "b"])).toThrow();
    expect(() => overlaySpriteRows(base, ["bbb"], 0, 2)).toThrow();
  });
});

describe("markSpriteRows", () => {
  it("repaints the given points", () => {
    expect(markSpriteRows(["....", "...."], [[0, 0], [3, 1]], "x")).toEqual(["x...", "...x"]);
  });

  it("refuses a point outside the sprite", () => {
    expect(() => markSpriteRows(["...."], [[4, 0]], "x")).toThrow();
    expect(() => markSpriteRows(["...."], [[0, 1]], "x")).toThrow();
  });
});
