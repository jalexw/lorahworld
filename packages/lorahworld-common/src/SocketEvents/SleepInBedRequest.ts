import type { z as zod } from "zod";
import { createBlockCellPositionSchema } from "@/Blocks/Block";

/**
 * Client → server request to make a bed the player's spawn point in this
 * world (a right click on one, whatever is held): from then on, a death
 * there — or arriving with nowhere else to be — wakes them beside it, for
 * as long as it stands (see `GameState/simulation/spawn-points/`). The
 * player hears `spawnPointUpdated`. Stamped with the authenticated uid by
 * the server; ignored for the dead, a spectator, a cell out of reach and
 * one that holds no bed.
 */
export function createSleepInBedRequestSchema(z: typeof zod) {
  return z
    .object({
      type: z.literal("sleepInBed"),
      uid: z.string().uuid(),
      /** Integer lattice cell of the bed. */
      position: createBlockCellPositionSchema(z),
      timestamp: z.number().nonnegative(),
    })
    .required({ type: true, uid: true, position: true, timestamp: true })
    .strict();
}

export type SleepInBedRequest = zod.infer<ReturnType<typeof createSleepInBedRequestSchema>>;
