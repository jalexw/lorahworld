// broadcast-time.ts

import { getWorldDayLengthMs } from "@lorahworld/common/WorldTime";
import type { IBroadcastContext } from "./broadcast-context";

/**
 * The world's clock (`timeSync`) every tick — and with it the world
 * settings clients simulate or draw with: friction, atmosphere, weather,
 * whether players may build.
 */
export function broadcastTime(
  ctx: Pick<
    IBroadcastContext,
    "broadcaster" | "state" | "config" | "world_id" | "server_tick" | "timestamp" | "world_time_epoch_ms"
  >,
): void {
  const { state, timestamp } = ctx;
  ctx.broadcaster.timeSync({
    type: "timeSync",
    server_tick: ctx.server_tick,
    server_time: timestamp,
    world: ctx.world_id,
    // Clamped so a freshly created world (epoch written a moment ago) can
    // never report a negative world time.
    world_time: Math.max(0, timestamp - ctx.world_time_epoch_ms),
    day_length: getWorldDayLengthMs(ctx.config),
    // The world's friction rides along so clients predict with the values
    // the server simulates with (fresh on join, after a swap, or a retune)
    ground_friction: state.ground_friction,
    air_friction: state.air_friction,
    // ...as do the atmosphere and live weather the client draws from
    atmosphere: state.atmosphere,
    weather: state.weather,
    // ...and whether players may build, so clients never try where not
    building: state.building,
  });
}
