// snow-fraction.ts
//
// Whether the precipitation falls as rain or snow where the camera is. The
// weather is the world's (one condition for the whole world, from the
// server), but what comes down depends on the ground under the viewer: over
// snowfields and ice it snows, and high on the peaks it snows whatever the
// ground. Pure, so it is unit-testable; the atmosphere eases the result so
// walking off a snowfield turns the snow to rain over a few seconds.

import type { TerrainType } from "@lorahworld/common/Terrain";

/** Ground that turns precipitation to snow. */
export const SNOWY_GROUND_TYPES: ReadonlySet<TerrainType> = new Set<TerrainType>(["SNOW", "ICE"]);

/** Ground heights between which rain turns to snow regardless of the ground. */
export const SNOW_LINE_START_HEIGHT = 11 as const satisfies number;
export const SNOW_LINE_FULL_HEIGHT = 15 as const satisfies number;

/** The share of the precipitation falling as snow, in [0, 1] (0 all rain, 1 all snow). */
export function resolveSnowFraction(
  ground: TerrainType | null,
  ground_height: number,
): number {
  if (ground && SNOWY_GROUND_TYPES.has(ground)) {
    return 1;
  }
  if (!Number.isFinite(ground_height)) {
    return 0;
  }
  const t: number = Math.min(
    1,
    Math.max(0, (ground_height - SNOW_LINE_START_HEIGHT) / (SNOW_LINE_FULL_HEIGHT - SNOW_LINE_START_HEIGHT)),
  );
  return t * t * (3 - 2 * t);
}
