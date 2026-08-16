// RenderDistance.ts
//
// The player's render distance setting: how many chunks around them the
// client asks the server to stream (and keeps loaded). The server enforces
// its own ceiling (`client_max_render_distance` in the public config), so
// the setting's effective value is clamped against the connected server.

import {
  DefaultChunkRenderDistance,
  DefaultClientMaxRenderDistance,
} from "@lorahworld/common/LorahworldServerConfig";

export const MIN_RENDER_DISTANCE = 2 as const satisfies number;

/**
 * Hard sanity ceiling for the *stored* preference, independent of any
 * server: a persisted value beyond this is a corrupt setting, not a wish.
 * The effective value is additionally clamped to the connected server's
 * `client_max_render_distance`.
 */
export const MAX_RENDER_DISTANCE_SETTING = 64 as const satisfies number;

export const DEFAULT_RENDER_DISTANCE =
  DefaultChunkRenderDistance as number satisfies number;

/** Clamp a stored/typed setting value into the sane persistable range. */
export function clampRenderDistanceSetting(value: number): number {
  if (!Number.isFinite(value)) {
    return DEFAULT_RENDER_DISTANCE;
  }
  return Math.min(
    MAX_RENDER_DISTANCE_SETTING,
    Math.max(MIN_RENDER_DISTANCE, Math.round(value)),
  );
}

/**
 * The render distance actually used against a server: the player's setting
 * clamped to that server's cap (queries beyond it would be refused anyway).
 * Pass the connected server's `client_max_render_distance`, or undefined
 * before the public config has arrived.
 */
export function effectiveRenderDistance(
  setting: number,
  server_max: number | undefined,
): number {
  const cap = server_max ?? DefaultClientMaxRenderDistance;
  return Math.max(
    MIN_RENDER_DISTANCE,
    Math.min(clampRenderDistanceSetting(setting), cap),
  );
}
