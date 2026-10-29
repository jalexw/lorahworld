// EditTerrainRequest.ts
//
// One stroke of the map editor's terrain brush (see `@/MapEditor`): raise,
// lower, flatten (to `level`, or the ground at the middle) or smooth the
// smooth ground within `radius` blocks of `center`. Sent as
// `editTerrain(request, ack)` by a player in a game mode that edits the
// map, for themselves; refused for players that are not admins, and
// answered with how much ground moved or why none did (not a map editor,
// out of reach, ground not generated yet, no smooth ground there).

import type { z as zod } from "zod";
import {
  MAX_TERRAIN_BRUSH_RADIUS,
  MIN_TERRAIN_BRUSH_RADIUS,
  createTerrainBrushToolIdSchema,
} from "@/MapEditor/terrain-brush/TerrainBrush";

export function createEditTerrainRequestSchema(z: typeof zod) {
  return z
    .object({
      tool: createTerrainBrushToolIdSchema(z),
      center: z
        .tuple([z.number().finite(), z.number().finite()])
        .describe("The brush's middle on the ground, world (x, z)."),
      radius: z.number().int().min(MIN_TERRAIN_BRUSH_RADIUS).max(MAX_TERRAIN_BRUSH_RADIUS),
      level: z
        .number()
        .finite()
        .optional()
        .describe("The height flatten levels to; the ground at the middle when omitted."),
    })
    .strict();
}

export type EditTerrainRequest = zod.infer<ReturnType<typeof createEditTerrainRequestSchema>>;

export function createEditTerrainResponseSchema(z: typeof zod) {
  return z.discriminatedUnion("ok", [
    z
      .object({
        ok: z.literal(true),
        tool: createTerrainBrushToolIdSchema(z),
        vertices: z.number().int().nonnegative().describe("Lattice vertices the stroke moved."),
        tiles: z.number().int().nonnegative().describe("Terrain tiles they were in."),
        ground_cover: z
          .number()
          .int()
          .nonnegative()
          .describe("Blocks of ground cover that moved with the ground (or went)."),
      })
      .strict(),
    z
      .object({
        ok: z.literal(false),
        reason: z.string().min(1),
      })
      .strict(),
  ]);
}

export type EditTerrainResponse = zod.infer<ReturnType<typeof createEditTerrainResponseSchema>>;
