"use client";

import type { PlayerAppearanceDefinition } from "@lorahworld/common/player";
import { characterAppearanceCacheKey } from "./characterAppearanceCacheKey";

/**
 * Edge length, in pixels, of a headshot rendered without an explicit size.
 * Small on purpose: the portrait is blown up with `image-rendering: pixelated`,
 * which is what gives it its chunky look.
 */
export const DEFAULT_HEADSHOT_PIXEL_SIZE = 48 as const satisfies number;

export interface ICreateCharacterHeadshotOptions {
  /** Edge length of the rendered image, in pixels. */
  size?: number;
}

/**
 * Rendered headshots are cached because the lobby re-renders its player list
 * on every server announcement, and most of those announcements change nothing
 * about how anyone looks.
 */
const headshotCache = new Map<string, string>();
const HEADSHOT_CACHE_LIMIT = 128 as const satisfies number;

function remember(key: string, dataUrl: string): void {
  if (headshotCache.size >= HEADSHOT_CACHE_LIMIT) {
    const oldest: string | undefined = headshotCache.keys().next().value;
    if (typeof oldest === "string") {
      headshotCache.delete(oldest);
    }
  }
  headshotCache.set(key, dataUrl);
}

/**
 * Render a character's appearance to a PNG data URL suitable for an `<img>`
 * `src`, by drawing the actual character model offscreen.
 *
 * Resolves to null where there is nothing to draw on — server-side rendering,
 * or a browser that cannot give us a WebGL context — so callers can fall back
 * to a placeholder instead of handling an exception.
 */
export async function createCharacterHeadshotDataUrl(
  appearance: PlayerAppearanceDefinition,
  options: ICreateCharacterHeadshotOptions = {},
): Promise<string | null> {
  const size: number = options.size ?? DEFAULT_HEADSHOT_PIXEL_SIZE;
  const key = `${size}:${characterAppearanceCacheKey(appearance)}`;

  const cached: string | undefined = headshotCache.get(key);
  if (cached !== undefined) {
    return cached;
  }

  if (typeof document === "undefined") {
    return null;
  }

  // three.js and react-three-fiber are only pulled in once a headshot is
  // actually drawn, so pages that show none (or that never reach the browser)
  // do not pay for them.
  const { renderCharacterHeadshot } = await import("./renderCharacterHeadshot");
  const dataUrl: string | null = await renderCharacterHeadshot(
    appearance,
    size,
  );
  if (dataUrl === null) {
    return null;
  }

  remember(key, dataUrl);
  return dataUrl;
}

export default createCharacterHeadshotDataUrl;
