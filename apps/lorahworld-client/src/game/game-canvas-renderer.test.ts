import { describe, expect, test } from "bun:test";
import { gameCanvasContextAttributes } from "./game-canvas-renderer";

describe("the game canvas's context", () => {
  test("is opaque, without a stencil buffer", () => {
    const attributes = gameCanvasContextAttributes(1);
    expect(attributes.alpha).toBe(false);
    expect(attributes.stencil).toBe(false);
    expect(attributes.depth).toBe(true);
    expect(attributes.powerPreference).toBe("high-performance");
  });

  test("asks for MSAA only below 2×", () => {
    expect(gameCanvasContextAttributes(1).antialias).toBe(true);
    expect(gameCanvasContextAttributes(2).antialias).toBe(false);
    expect(gameCanvasContextAttributes(3).antialias).toBe(false);
  });
});
