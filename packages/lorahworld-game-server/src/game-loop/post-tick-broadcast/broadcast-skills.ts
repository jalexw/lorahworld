// broadcast-skills.ts

import type { IBroadcastContext } from "./broadcast-context";
import { markFirst } from "./once-per-tick";

/**
 * A player's skill progress (`skillsUpdated`), read from the final state,
 * to their own room — one snapshot a tick however many times it changed
 * (the combat log's `skillsUpdated` entries, a join).
 */
export function sendSkillsSnapshot(
  ctx: Pick<IBroadcastContext, "broadcaster" | "state" | "world_id" | "server_tick" | "skillsSent">,
  uid: string,
): void {
  const skills = ctx.state.player_skills[uid];
  if (!skills || !markFirst(ctx.skillsSent, uid)) {
    return; // left this tick, or already sent
  }
  ctx.broadcaster.skillsUpdated(
    { type: "skillsUpdated", world: ctx.world_id, uid, skills, server_tick: ctx.server_tick },
    uid,
  );
}
