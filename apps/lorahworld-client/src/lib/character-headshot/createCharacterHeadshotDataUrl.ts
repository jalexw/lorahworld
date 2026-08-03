"use client";

import type { PlayerAppearanceDefinition } from "@lorahworld/common/player";
import {
  buildCharacterHeadshotPixels,
  DEFAULT_HEADSHOT_PIXEL_SIZE,
  type CharacterHeadshotPixels,
} from "./buildCharacterHeadshotPixels";
import { parseHexColor, type IRgbColor } from "./headshot-colors";
import {
  resolveHeadshotAppearance,
  type ResolvedHeadshotAppearance,
} from "./resolveHeadshotAppearance";

export interface ICreateCharacterHeadshotOptions {
  /**
   * Edge length of the rendered image, in pixels. Small on purpose: the
   * headshot is meant to be blown up with `image-rendering: pixelated`.
   */
  size?: number;
}

/**
 * Rendered headshots are cached because the lobby re-renders its player list
 * on every server announcement, and most of those announcements change nothing
 * about how anyone looks.
 */
const headshotCache = new Map<string, string>();
const HEADSHOT_CACHE_LIMIT = 128 as const satisfies number;

function cacheKey(
  appearance: ResolvedHeadshotAppearance,
  size: number,
): string {
  // resolveHeadshotAppearance builds its result from a fixed object literal,
  // so the serialized key order is stable.
  return `${size}:${JSON.stringify(appearance)}`;
}

function remember(key: string, dataUrl: string): void {
  if (headshotCache.size >= HEADSHOT_CACHE_LIMIT) {
    const oldest: string | undefined = headshotCache.keys().next().value;
    if (typeof oldest === "string") {
      headshotCache.delete(oldest);
    }
  }
  headshotCache.set(key, dataUrl);
}

/** Paint a rasterized headshot onto a canvas of exactly its pixel size. */
export function drawCharacterHeadshot(
  headshot: CharacterHeadshotPixels,
  canvas: HTMLCanvasElement,
): boolean {
  const { size, pixels } = headshot;
  canvas.width = size;
  canvas.height = size;

  const context: CanvasRenderingContext2D | null = canvas.getContext("2d");
  if (!context) {
    return false;
  }

  const image: ImageData = context.createImageData(size, size);
  const parsedColors = new Map<string, IRgbColor | null>();

  for (let index = 0; index < pixels.length; index++) {
    const color: string | null = pixels[index] ?? null;
    if (color === null) {
      continue;
    }
    let rgb: IRgbColor | null | undefined = parsedColors.get(color);
    if (rgb === undefined) {
      rgb = parseHexColor(color);
      parsedColors.set(color, rgb);
    }
    if (!rgb) {
      continue;
    }
    const offset: number = index * 4;
    image.data[offset] = rgb.r;
    image.data[offset + 1] = rgb.g;
    image.data[offset + 2] = rgb.b;
    image.data[offset + 3] = 255;
  }

  context.putImageData(image, 0, 0);
  return true;
}

/**
 * Render a character's appearance to a PNG data URL suitable for an `<img>`
 * `src`.
 *
 * Returns null where there is no canvas to draw on (server-side rendering, or
 * a browser that refuses a 2D context), so callers can fall back to a
 * placeholder instead of handling an exception.
 */
export function createCharacterHeadshotDataUrl(
  appearance: PlayerAppearanceDefinition,
  options: ICreateCharacterHeadshotOptions = {},
): string | null {
  const size: number = options.size ?? DEFAULT_HEADSHOT_PIXEL_SIZE;
  const resolved: ResolvedHeadshotAppearance =
    resolveHeadshotAppearance(appearance);
  const key: string = cacheKey(resolved, size);

  const cached: string | undefined = headshotCache.get(key);
  if (cached !== undefined) {
    return cached;
  }

  if (typeof document === "undefined") {
    return null;
  }

  const canvas: HTMLCanvasElement = document.createElement("canvas");
  if (!drawCharacterHeadshot(buildCharacterHeadshotPixels(appearance, size), canvas)) {
    return null;
  }

  const dataUrl: string = canvas.toDataURL("image/png");
  remember(key, dataUrl);
  return dataUrl;
}

export default createCharacterHeadshotDataUrl;
