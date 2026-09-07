// apply-healing.ts
//
// The healing counterparts of apply-damage.ts: restore health to a player
// or a mob, never past its maximum, and log what actually landed so the
// client can play heal feedback where and when it happened. Healing that
// would overflow the maximum is forfeited (a full-health target is simply
// left alone and nothing is logged), and Defense plays no part — a mended
// wound is a mended wound.

import type { TCombatEntityRef } from "@/Combat/CombatLogEntry";
import {
  getMobTypeDefinition,
  type MobTypeDefinition,
} from "@/Combat/MobType";
import { getPlayerHitboxCenterHeight } from "@/Combat/character-metrics";
import type { IApplyDamageOpts } from "./combat-simulation-opts";

/**
 * Restore up to `amount` health to a living player. Dead (or unspawned)
 * players are ignored: the respawn flow brings them back at full health.
 * Returns the health actually restored, which is zero for a player already
 * at their maximum.
 */
export function healPlayer(
  { state, log }: IApplyDamageOpts,
  uid: string,
  amount: number,
  source: TCombatEntityRef,
): number {
  const playerState = state.player_states[uid];
  const movementData = state.player_positions[uid];
  if (!playerState || !movementData || playerState.health <= 0) {
    return 0;
  }
  const restored: number = Math.min(
    Math.max(0, amount),
    Math.max(0, playerState.max_health - playerState.health),
  );
  if (restored <= 0) {
    return 0;
  }
  playerState.health = Math.min(
    playerState.max_health,
    playerState.health + restored,
  );
  log({
    kind: "entityHealed",
    target: { kind: "player", uid },
    source,
    amount: restored,
    position: [
      movementData.position[0],
      movementData.position[1] +
        getPlayerHitboxCenterHeight(state.player_appearances[uid]),
      movementData.position[2],
    ],
  });
  return restored;
}

/**
 * Restore up to `amount` health to a mob, never past its type's maximum.
 * Unknown mob ids (one killed earlier this tick) are ignored. Returns the
 * health actually restored.
 */
export function healMob(
  { state, log }: IApplyDamageOpts,
  mob_id: string,
  amount: number,
  source: TCombatEntityRef,
): number {
  const mob = state.mobs[mob_id];
  if (!mob) {
    return 0;
  }
  const definition: MobTypeDefinition = getMobTypeDefinition(mob.mob_type_id);
  const restored: number = Math.min(
    Math.max(0, amount),
    Math.max(0, definition.max_health - mob.health),
  );
  if (restored <= 0) {
    return 0;
  }
  mob.health = Math.min(definition.max_health, mob.health + restored);
  log({
    kind: "entityHealed",
    target: { kind: "mob", mob_id },
    source,
    amount: restored,
    position: [
      mob.position[0],
      mob.position[1] + definition.hitbox_center_height,
      mob.position[2],
    ],
  });
  return restored;
}
