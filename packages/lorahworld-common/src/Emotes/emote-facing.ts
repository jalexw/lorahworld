// emote-facing.ts
//
// Which way a character faces while acting out an emote: where the
// performer was facing when they emoted (their camera's heading), sent with
// the emote and announced with it, so every client — theirs included —
// turns the character the same way. Clients cannot otherwise tell where a
// player standing still is facing: the world only broadcasts how they move.
//
// A yaw in radians like a mob's or an NPC's `facing_yaw`: forward is
// (sin yaw, 0, cos yaw), so 0 faces +z.

/** The same heading as `yaw`, in [-π, π] (how the world announces it). */
export function wrapEmoteFacing(yaw: number): number {
  return Math.atan2(Math.sin(yaw), Math.cos(yaw));
}
