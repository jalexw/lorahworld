import { describe, expect, test } from "bun:test";
import { paletteHex } from "./palette-color";

describe("paletteHex", () => {
  test("writes a palette colour as a CSS hex string, alpha dropped", () => {
    expect(paletteHex({ a: [255, 8, 0, 255], b: [1, 2, 3, 128] }, "a")).toBe("#ff0800");
    expect(paletteHex({ b: [1, 2, 3, 128] }, "b")).toBe("#010203");
  });

  test("refuses a key the palette lacks", () => {
    expect(() => paletteHex({}, "a")).toThrow();
  });
});
