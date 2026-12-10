// broadcast-out-of-range.ts
//
// Tell each player which players and mobs went out of their range this tick
// (`entitiesOutOfRange`, to them alone): nothing more will be said of where
// those are until they come back into range (see ../interest/), so the
// client forgets them rather than leave them frozen where it last saw them.

import type { IInterestUpdate } from "../interest";
import type { IBroadcastContext } from "./broadcast-context";

export function broadcastOutOfRange(
  ctx: Pick<IBroadcastContext, "broadcaster" | "world_id" | "server_tick">,
  interest: Pick<IInterestUpdate, "outOfRange">,
): void {
  for (const [uid, gone] of interest.outOfRange) {
    ctx.broadcaster.entitiesOutOfRange(
      {
        type: "entitiesOutOfRange",
        world: ctx.world_id,
        players: [...gone.players],
        mobs: [...gone.mobs],
        server_tick: ctx.server_tick,
      },
      uid,
    );
  }
}
