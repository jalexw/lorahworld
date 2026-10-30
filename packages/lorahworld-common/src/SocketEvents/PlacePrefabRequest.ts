// PlacePrefabRequest.ts
//
// The map editor's prefab tool (see `@/Prefabs`, `@/MapEditor`): set a
// pre-made structure down whole — a cottage, a goblin camp, a wizard's
// totem, an abandoned castle rolled from `seed` — with its ground layer in
// `anchor` (under its middle), turned `rotation` quarter turns clockwise.
// Sent as `placePrefab(request, ack)` by a player in a game mode that edits
// the map, for themselves; refused for players that are not admins, and
// answered with how much was built or why nothing was (not a map editor,
// out of reach, ground not generated yet).

import type { z as zod } from "zod";
import { createBlockCellPositionSchema } from "@/Blocks/Block";
import { createPrefabIdSchema } from "@/Prefabs/PrefabType";

export function createPlacePrefabRequestSchema(z: typeof zod) {
  return z
    .object({
      prefab_id: createPrefabIdSchema(z),
      anchor: createBlockCellPositionSchema(z).describe(
        "The cell the prefab's ground layer rests in, under its middle.",
      ),
      rotation: z.number().int().min(0).max(3).describe("Quarter turns clockwise seen from above."),
      seed: z
        .number()
        .int()
        .min(0)
        .max(0xffff_ffff)
        .describe("What a rolled prefab (a castle) is rolled from; ignored by the others."),
    })
    .strict();
}

export type PlacePrefabRequest = zod.infer<ReturnType<typeof createPlacePrefabRequestSchema>>;

export function createPlacePrefabResponseSchema(z: typeof zod) {
  const cell = z.tuple([z.number().int(), z.number().int(), z.number().int()]);
  return z.discriminatedUnion("ok", [
    z
      .object({
        ok: z.literal(true),
        prefab_id: createPrefabIdSchema(z),
        placed: z.number().int().nonnegative().describe("Blocks laid."),
        cleared: z.number().int().nonnegative().describe("Cells cleared and left empty."),
        bounds: z.object({ min: cell, max: cell }).strict().describe("The cells it claimed."),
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

export type PlacePrefabResponse = zod.infer<ReturnType<typeof createPlacePrefabResponseSchema>>;
