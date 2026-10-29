// TerrainBrush.ts
//
// The map editor's terrain tools: a round brush laid on smooth ground (the
// `heightfield` tiles of `biome_v2`, see `@/Terrain`) that raises it,
// lowers it, flattens it to a level or smooths it out, each stroke strongest
// at the brush's middle and fading to nothing at its rim. A stroke moves
// the heights of the lattice vertices under the brush (see
// `brush-stroke-heights.ts`) in every tile that holds them, so the ground
// stays one seamless surface across chunk borders. Terraced and flat
// worlds' tiles have no vertices to move: the brush only shapes smooth
// ground. Like every other registry, the tools are data the wire, the
// server and the editor's panel walk.

import type { z as zod } from "zod";

export const terrainBrushToolIds = [
  "raise",
  "lower",
  "flatten",
  "smooth",
] as const satisfies readonly string[];

export type TerrainBrushToolId = (typeof terrainBrushToolIds)[number];

export function isTerrainBrushToolId(value: unknown): value is TerrainBrushToolId {
  return typeof value === "string" && (terrainBrushToolIds as readonly string[]).includes(value);
}

export function createTerrainBrushToolIdSchema(z: typeof zod) {
  return z.enum(terrainBrushToolIds);
}

export interface ITerrainBrushToolDefinition {
  readonly tool_id: TerrainBrushToolId;
  readonly display_name: string;
  readonly description: string;
}

export const TERRAIN_BRUSH_TOOLS: Record<TerrainBrushToolId, ITerrainBrushToolDefinition> = {
  raise: {
    tool_id: "raise",
    display_name: "Raise",
    description: "Lift the ground under the brush, most at its middle — hold to build up a hill.",
  },
  lower: {
    tool_id: "lower",
    display_name: "Lower",
    description: "Sink the ground under the brush, most at its middle — hold to dig out a hollow or a lake bed.",
  },
  flatten: {
    tool_id: "flatten",
    display_name: "Flatten",
    description: "Level the ground under the brush to the height where you first pressed — a terrace to build on.",
  },
  smooth: {
    tool_id: "smooth",
    display_name: "Smooth",
    description: "Soften bumps and steps under the brush into gentle slopes.",
  },
};

/** The brush's radius, in blocks. */
export const MIN_TERRAIN_BRUSH_RADIUS = 1 as const satisfies number;
export const MAX_TERRAIN_BRUSH_RADIUS = 8 as const satisfies number;
export const DEFAULT_TERRAIN_BRUSH_RADIUS = 3 as const satisfies number;

/** How far one stroke raises or lowers the ground at the brush's middle. */
export const TERRAIN_BRUSH_STEP = 0.5 as const satisfies number;

/** How much of the way to its neighbours' average one smoothing stroke moves a vertex at the middle. */
export const TERRAIN_BRUSH_SMOOTHING = 0.6 as const satisfies number;

/** One stroke of the brush. */
export interface ITerrainBrushStroke {
  readonly tool: TerrainBrushToolId;
  /** The brush's middle on the ground, world (x, z). */
  readonly center: readonly [x: number, z: number];
  readonly radius: number;
  /** The height `flatten` levels to (the ground at the middle when omitted). */
  readonly level?: number;
}
