// DungeonState.ts
//
// The dungeon records a world's game state carries:
//
// - `dungeon`, in a dungeon world: which dungeon it is, where its exit rift
//   leads (the world the adventurers came from, and the spot in front of the
//   rift they came through), and its progress — the roster's monsters slain
//   so far and whether it is cleared. The progress is what the server saves
//   (`createWorldDungeonProgressSchema`), so a dungeon unloaded half cleared
//   boots with its dead still dead. `posted_spawn_ids` (the roster's monsters
//   put into the world since it booted) is in memory only.
// - `dungeon_portal_sites`, in an overworld: the rifts standing open in it,
//   keyed by the dungeon world each leads to. In memory only, like the rift
//   blocks themselves: a restarted world has no rifts open.

import type { z as zod } from "zod";
import { createWorldIdSchema } from "@/WorldDefinition";
import { createBlockCellPositionSchema } from "@/Blocks/Block";
import { dungeonTypeIds } from "./DungeonType";
import { DUNGEON_GATE_AXES } from "./dungeon-gate";

function createPositionSchema(z: typeof zod) {
  return z.tuple([z.number(), z.number(), z.number()]);
}

/** A dungeon's progress, as saved between its world's boots. */
export function createWorldDungeonProgressSchema(z: typeof zod) {
  return z
    .object({
      slain_spawn_ids: z
        .array(z.number().int().nonnegative())
        .describe("Roster spawn ids of the dungeon's monsters slain so far."),
      cleared: z
        .boolean()
        .describe("Whether every monster has been slain and the exit rift opened."),
    })
    .strict();
}

export type WorldDungeonProgress = zod.infer<
  ReturnType<typeof createWorldDungeonProgressSchema>
>;

/** What makes a world a dungeon: which one, its way out, its progress. */
export function createWorldDungeonSchema(z: typeof zod) {
  return createWorldDungeonProgressSchema(z)
    .extend({
      dungeon_type_id: z.enum(dungeonTypeIds),
      return_world_id: createWorldIdSchema(z).describe(
        "The world the exit rift leads back to (the one the dungeon's rift opened in).",
      ),
      return_position: createPositionSchema(z)
        .nullable()
        .describe("Where in that world a player leaving through the exit rift stands; null for its spawn."),
    })
    .strict();
}

export type WorldDungeon = zod.infer<ReturnType<typeof createWorldDungeonSchema>>;

/** The game state's `dungeon` record (a dungeon world's). */
export function createDungeonStateSchema(z: typeof zod) {
  return createWorldDungeonSchema(z)
    .extend({
      posted_spawn_ids: z
        .array(z.number().int().nonnegative())
        .describe("Roster spawn ids put into the world as mobs since it booted (alive or slain)."),
    })
    .strict();
}

export type DungeonState = zod.infer<ReturnType<typeof createDungeonStateSchema>>;

/** One rift standing open in an overworld. */
export function createDungeonPortalSiteSchema(z: typeof zod) {
  return z
    .object({
      dungeon_type_id: z.enum(dungeonTypeIds),
      anchor: createBlockCellPositionSchema(z),
      axis: z.enum(DUNGEON_GATE_AXES),
      return_position: createPositionSchema(z),
      closes_at_tick: z.number().int().nonnegative(),
    })
    .strict();
}

export type DungeonPortalSite = zod.infer<
  ReturnType<typeof createDungeonPortalSiteSchema>
>;
