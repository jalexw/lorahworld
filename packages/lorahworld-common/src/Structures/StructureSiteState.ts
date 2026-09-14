import type { z as zod } from "zod";
import { createBlockCellPositionSchema } from "@/Blocks/Block";
import { structureTypeIds } from "./StructureType";

/**
 * The server's record of one structure site whose garrison has been roused
 * at least once (see `GameState/simulation/spawn-structure-garrisons.ts`):
 * which guards are (or were) posted there, how many of them have been
 * slain, and — once the whole garrison is dead — when a returning player
 * will find it manned again. Sites live only in memory with the world's
 * game state, so a restarted world garrisons every structure afresh.
 */
export function createStructureSiteStateSchema(z: typeof zod) {
  return z
    .object({
      structure_id: z.enum(structureTypeIds),
      anchor: createBlockCellPositionSchema(z),
      /** Ids of every guard spawned in the current garrison (dead or alive). */
      mob_ids: z.string().uuid().array(),
      /** Guards of the current garrison killed by players. */
      slain: z.number().int().nonnegative(),
      /**
       * Server tick from which the (fully slain) garrison may be replaced.
       * Absent while any guard still stands, or was merely despawned.
       */
      respawn_at_tick: z.number().int().nonnegative().optional(),
    })
    .required({
      structure_id: true,
      anchor: true,
      mob_ids: true,
      slain: true,
    })
    .strict();
}

export type StructureSiteState = zod.infer<
  ReturnType<typeof createStructureSiteStateSchema>
>;
