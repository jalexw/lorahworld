// game-canvas-renderer.ts
//
// The game canvas's WebGL renderer, made with a WebGL2 context of our own
// settings rather than three.js's: three.js always asks for a context with
// an alpha channel (its `alpha` option only sets the clear alpha), and the
// browser then blends the whole canvas over the page every frame. The sky
// and the fog cover every pixel, so the game's context is opaque — one
// full-screen blend fewer for the compositor, which phones' GPUs feel.
// MSAA only below 2× (`lib/ResolutionScale.ts`); no stencil buffer, as
// three.js's own default. Should the browser refuse the context with these
// settings, three.js makes its own as before.

import { WebGLRenderer, type WebGLRendererParameters } from "three";
import { shouldAntialias } from "@/lib/ResolutionScale";

/**
 * What react-three-fiber hands a `gl` factory: its defaults and the canvas
 * (always the page's own canvas element here, never an offscreen one).
 */
type GameCanvasDefaults = Omit<WebGLRendererParameters, "canvas"> & { canvas: unknown };

/** The context the game canvas asks for on a screen of `device_pixel_ratio`. */
export function gameCanvasContextAttributes(device_pixel_ratio: number): WebGLContextAttributes {
  return {
    alpha: false,
    antialias: shouldAntialias(device_pixel_ratio),
    depth: true,
    stencil: false,
    premultipliedAlpha: true,
    preserveDrawingBuffer: false,
    powerPreference: "high-performance",
  };
}

/** react-three-fiber's `gl` factory for the game canvas. */
export function createGameCanvasRenderer(defaults: GameCanvasDefaults): WebGLRenderer {
  const attributes = gameCanvasContextAttributes(typeof window === "undefined" ? 1 : window.devicePixelRatio);
  const canvas = defaults.canvas as HTMLCanvasElement;
  const context = canvas.getContext("webgl2", attributes);
  return new WebGLRenderer({
    ...defaults,
    canvas,
    ...(context ? { context } : {}),
    alpha: false,
    antialias: attributes.antialias,
    stencil: false,
  });
}
