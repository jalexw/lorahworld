// ground-mood.ts
//
// The air over different ground: a warm haze over sand, a bright white glare
// over snow and ice, a golden dust over the savanna, an amber haze in the
// autumn woods and a grey murk among the dead trees. The atmosphere tints
// its fog and horizon toward the mood of the ground under the camera (eased
// over a few seconds) and pulls the fog in by its density. A registry, so a
// new ground's mood is one more entry. Pure.

import type { TerrainType } from "@lorahworld/common/Terrain";

export interface IGroundMood {
  /** The haze's color (sRGB hex). */
  tint: `#${string}`;
  /** How far the fog and horizon are pulled toward the tint, in [0, 1]. */
  strength: number;
  /** Multiplier on the fog distances (below 1 thickens the air). */
  fog_scale: number;
}

/** The mood of ground with none of its own: clear air, untouched. */
export const NEUTRAL_GROUND_MOOD: IGroundMood = { tint: "#ffffff", strength: 0, fog_scale: 1 };

export const GROUND_MOODS: Readonly<Partial<Record<TerrainType, IGroundMood>>> = {
  SAND: { tint: "#e9c88f", strength: 0.22, fog_scale: 0.9 },
  SNOW: { tint: "#eef4ff", strength: 0.28, fog_scale: 0.85 },
  ICE: { tint: "#e4efff", strength: 0.28, fog_scale: 0.85 },
  DRY_GRASS: { tint: "#e3cf96", strength: 0.14, fog_scale: 0.95 },
  AUTUMN_GRASS: { tint: "#e0a46e", strength: 0.12, fog_scale: 0.95 },
  DIRT: { tint: "#77736b", strength: 0.32, fog_scale: 0.72 },
};

/** The mood of the air over a ground (neutral where it has none, or off the terrain). */
export function getGroundMood(ground: TerrainType | null): IGroundMood {
  return (ground && GROUND_MOODS[ground]) || NEUTRAL_GROUND_MOOD;
}
