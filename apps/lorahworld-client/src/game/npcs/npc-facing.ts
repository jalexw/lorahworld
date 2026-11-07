// npc-facing.ts
//
// Which way an NPC turns: to look at the local player once they come
// close, and back to where they stood facing once the player goes. Purely
// cosmetic (each client turns them to its own player), and smooth — eased
// round the shorter way at a turning rate. Pure.

/** How close the player comes before an NPC turns to look at them. */
export const NPC_LOOK_AT_PLAYER_RADIUS = 6 as const satisfies number;
/** How fast an NPC turns (radians a second). */
export const NPC_TURN_RATE = 4 as const satisfies number;

type Vec3 = readonly [number, number, number];

/** The yaw an NPC at `npc` wants to face: the player's if near, else their own. */
export function npcDesiredYaw(npc: Vec3, home_yaw: number, player: Vec3 | null): number {
  if (!player) {
    return home_yaw;
  }
  const dx: number = player[0] - npc[0];
  const dz: number = player[2] - npc[2];
  const distance: number = Math.hypot(dx, dz);
  if (distance > NPC_LOOK_AT_PLAYER_RADIUS || distance < 1e-3) {
    return home_yaw;
  }
  // Forward is (sin(yaw), 0, cos(yaw))
  return Math.atan2(dx, dz);
}

/** The signed shortest turn from one yaw to another, in (-π, π]. */
export function shortestYawDelta(from: number, to: number): number {
  let delta: number = (to - from) % (2 * Math.PI);
  if (delta > Math.PI) delta -= 2 * Math.PI;
  if (delta <= -Math.PI) delta += 2 * Math.PI;
  return delta;
}

/** One frame's turn towards `target`, at most `rate * dt` round the shorter way. */
export function turnYawTowards(current: number, target: number, dt: number, rate: number = NPC_TURN_RATE): number {
  const delta: number = shortestYawDelta(current, target);
  const step: number = rate * Math.max(0, dt);
  return Math.abs(delta) <= step ? current + delta : current + Math.sign(delta) * step;
}
