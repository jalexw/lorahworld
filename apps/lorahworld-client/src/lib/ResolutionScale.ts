// ResolutionScale.ts
//
// How many pixels the game canvas draws: the game menu's "Resolution"
// setting. The canvas draws at the screen's device pixel ratio, capped at
// MAX_PIXEL_RATIO (a phone's 3× screen draws at 2×), times the chosen
// scale — or, at "Auto" (the default), at whichever step of
// `autoPixelRatioSteps` keeps the frame rate up (`game/resolution/`).
// Every pixel costs the GPU its lighting, fog and shadow lookups, so on a
// high-density screen this is the biggest lever on the GPU's work: 2× draws
// four times the pixels of 1×. Antialiasing (MSAA) is asked for only below
// 2× — at 2× and up the pixels are small enough without it, and it would
// multiply those four times again. Pure.

import { z } from "zod";

export const resolutionScaleSchema = z.enum(["auto", "100", "75", "50"]);

export type ResolutionScale = z.infer<typeof resolutionScaleSchema>;

export const RESOLUTION_SCALE_LABELS: Record<ResolutionScale, string> = {
  auto: "Auto",
  "100": "Full",
  "75": "75%",
  "50": "50%",
};

export const DEFAULT_RESOLUTION_SCALE: ResolutionScale = "auto";

/** The densest the canvas ever draws, whatever the screen. */
export const MAX_PIXEL_RATIO = 2 as const satisfies number;

/** "Auto" never goes coarser than this many pixels per CSS pixel. */
export const AUTO_MIN_PIXEL_RATIO = 0.75 as const satisfies number;

/** The scales "Auto" steps through, finest first. */
export const AUTO_RESOLUTION_SCALES: readonly number[] = [1, 0.85, 0.7, 0.6, 0.5];

const FIXED_SCALES: Record<Exclude<ResolutionScale, "auto">, number> = {
  "100": 1,
  "75": 0.75,
  "50": 0.5,
};

/** The screen's device pixel ratio, capped (1 where it is unknown). */
export function basePixelRatio(device_pixel_ratio: number): number {
  const ratio = Number.isFinite(device_pixel_ratio) && device_pixel_ratio > 0 ? device_pixel_ratio : 1;
  return Math.min(ratio, MAX_PIXEL_RATIO);
}

/** The pixel ratio a fixed setting draws at ("auto" starts from the full ratio). */
export function fixedPixelRatio(scale: ResolutionScale, device_pixel_ratio: number): number {
  const base = basePixelRatio(device_pixel_ratio);
  return scale === "auto" ? base : base * FIXED_SCALES[scale];
}

/** The pixel ratios "Auto" may use on this screen, finest first. */
export function autoPixelRatioSteps(device_pixel_ratio: number): number[] {
  const base = basePixelRatio(device_pixel_ratio);
  const steps = AUTO_RESOLUTION_SCALES.map((scale) => base * scale).filter(
    (ratio) => ratio >= AUTO_MIN_PIXEL_RATIO - 1e-9,
  );
  return steps.length > 0 ? steps : [base];
}

/** Whether the canvas asks for MSAA (fixed when the WebGL context is made). */
export function shouldAntialias(device_pixel_ratio: number): boolean {
  return basePixelRatio(device_pixel_ratio) < 2;
}
