import type { z as zod } from "zod";
import { createWorldIdSchema } from "@/WorldDefinition";
import { dungeonTypeIds } from "@/Dungeons/DungeonType";
import { dungeonObjectiveIds } from "@/Dungeons/objectives/DungeonObjective";
import { mobTypeIds } from "@/Combat/MobTypeDefinition";

/**
 * How far a dungeon has been cleared — sent to the whole dungeon world
 * whenever a monster of its roster falls (or the way out opens), and to
 * each player as they arrive. Only dungeon worlds send it. Clients show it
 * in the HUD: which dungeon, its objective and how far along it is (the
 * monsters it targets — all of them, or the bosses — slain and still
 * standing), how many of its monsters are slain, and whether the exit rift
 * is open.
 */
export function createAnnounceDungeonStatusEventSchema(z: typeof zod) {
  return z
    .object({
      type: z.literal("dungeonStatus"),
      world: createWorldIdSchema(z),
      dungeon_type_id: z.enum(dungeonTypeIds),
      monsters_total: z.number().int().nonnegative(),
      monsters_slain: z.number().int().nonnegative(),
      objective_id: z.enum(dungeonObjectiveIds),
      targets_total: z.number().int().nonnegative(),
      targets_slain: z.number().int().nonnegative(),
      targets_remaining: z
        .array(z.enum(mobTypeIds))
        .describe("The mob type of each objective target still standing."),
      cleared: z.boolean(),
      server_tick: z.number().nonnegative().int(),
      server_timestamp: z.number().nonnegative(),
    })
    .strict();
}

export type AnnounceDungeonStatusEvent = zod.infer<
  ReturnType<typeof createAnnounceDungeonStatusEventSchema>
>;
