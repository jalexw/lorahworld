// broadcast-mobs.ts
//
// The mobs' part of the broadcast (the `broadcast.mobs` span): every live
// mob's state, every tick (`mobStateUpdated`), to the players in range of
// it (see ../interest/) — a mob nobody is near goes unsent.

import type { AnnounceMobStateEvent } from "@lorahworld/common/SocketEvents";
import {
  getMobTypeDefinition,
  isMobShorn,
  type ServerMobState,
} from "@lorahworld/common/Combat";
import { audienceFor, type IInterestUpdate } from "../interest";
import type { IBroadcastContext } from "./broadcast-context";

type TMobStamp = Pick<IBroadcastContext, "world_id" | "server_tick" | "timestamp">;

/** A mob as clients see it: the optional parts only while they apply. */
export function mobStateEvent(
  mob: ServerMobState,
  { world_id, server_tick, timestamp }: TMobStamp,
): AnnounceMobStateEvent {
  return {
    type: "mobStateUpdated",
    world: world_id,
    mob_id: mob.mob_id,
    mob_type_id: mob.mob_type_id,
    ...(mob.variant_id !== undefined ? { variant_id: mob.variant_id } : {}),
    position: mob.position,
    velocity: mob.velocity,
    health: mob.health,
    max_health: getMobTypeDefinition(mob.mob_type_id).max_health,
    facing_yaw: mob.facing_yaw,
    ...(mob.status_effects && mob.status_effects.length > 0
      ? { status_effects: mob.status_effects.map((effect) => effect.effect_id) }
      : {}),
    // A sheep shorn of its fleece, until it grows back
    ...(isMobShorn(mob, server_tick) ? { shorn: true as const } : {}),
    server_tick,
    server_timestamp: timestamp,
  };
}

export function broadcastMobStates(
  ctx: TMobStamp & Pick<IBroadcastContext, "broadcaster" | "state" | "users">,
  interest: Pick<IInterestUpdate, "mobAudiences">,
): void {
  for (const mob of Object.values(ctx.state.mobs)) {
    const audience = audienceFor(interest.mobAudiences.get(mob.mob_id), ctx.users);
    if (audience !== null) {
      ctx.broadcaster.mobStateUpdated(mobStateEvent(mob, ctx), audience);
    }
  }
}
