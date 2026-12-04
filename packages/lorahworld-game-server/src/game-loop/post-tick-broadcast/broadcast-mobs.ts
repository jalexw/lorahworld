// broadcast-mobs.ts
//
// The mobs' part of the broadcast (the `broadcast.mobs` span): every live
// mob's state to the world, every tick (`mobStateUpdated`).

import type { AnnounceMobStateEvent } from "@lorahworld/common/SocketEvents";
import {
  getMobTypeDefinition,
  isMobShorn,
  type ServerMobState,
} from "@lorahworld/common/Combat";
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

export function broadcastMobStates(ctx: TMobStamp & Pick<IBroadcastContext, "broadcaster" | "state">): void {
  for (const mob of Object.values(ctx.state.mobs)) {
    ctx.broadcaster.mobStateUpdated(mobStateEvent(mob, ctx));
  }
}
