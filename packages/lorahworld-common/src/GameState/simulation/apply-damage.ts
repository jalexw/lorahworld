import type { TCombatEntityRef } from "@/Combat/CombatLogEntry";
import {
  getMobTypeDefinition,
  type MobTypeDefinition,
} from "@/Combat/MobType";
import { getPlayerHitboxCenterHeight } from "@/Combat/character-metrics";
import { mitigateDamageByDefense } from "@/PlayerStats/stat-modifiers";
import {
  getPlayerStatsForCombat,
  type IApplyDamageOpts,
} from "./combat-simulation-opts";

/**
 * Deal damage to a player. Already-dead (or unspawned) players are ignored,
 * and a killing blow records the death tick, which is what the respawn
 * scheduling in the next tick keys off.
 *
 * `amount` is the raw hit (a swing's or projectile's damage); what the
 * player actually loses is that after their Defense stat, and the logged
 * entry reports the mitigated amount — the number that really came off.
 */
export function damagePlayer(
  opts: IApplyDamageOpts,
  uid: string,
  amount: number,
  source: TCombatEntityRef,
): void {
  const { state, log } = opts;
  const playerState = state.player_states[uid];
  const movementData = state.player_positions[uid];
  if (!playerState || !movementData || playerState.health <= 0) {
    return;
  }
  const mitigated: number = mitigateDamageByDefense(
    amount,
    getPlayerStatsForCombat(state, uid),
  );
  const newHealth: number = Math.max(0, playerState.health - mitigated);
  playerState.health = newHealth;
  log({
    kind: "entityDamaged",
    target: { kind: "player", uid },
    source,
    amount: mitigated,
    position: [
      movementData.position[0],
      movementData.position[1] +
        getPlayerHitboxCenterHeight(state.player_appearances[uid]),
      movementData.position[2],
    ],
  });
  if (newHealth <= 0) {
    state.player_last_death[uid] = state.server_tick;
    opts.onPlayerKilled?.(uid);
  }
}

/**
 * Deal damage to a mob, removing it (and logging its death) when its health
 * runs out. Unknown mob ids are ignored, so a mob killed earlier in the same
 * tick cannot be damaged twice.
 */
export function damageMob(
  { state, log }: IApplyDamageOpts,
  mob_id: string,
  amount: number,
  source: TCombatEntityRef,
): void {
  const mob = state.mobs[mob_id];
  if (!mob) {
    return;
  }
  const definition: MobTypeDefinition = getMobTypeDefinition(mob.mob_type_id);
  const newHealth: number = Math.max(0, mob.health - amount);
  mob.health = newHealth;
  log({
    kind: "entityDamaged",
    target: { kind: "mob", mob_id },
    source,
    amount,
    position: [
      mob.position[0],
      mob.position[1] + definition.hitbox_center_height,
      mob.position[2],
    ],
  });
  if (newHealth <= 0) {
    delete state.mobs[mob_id];
    // A structure's guard falling counts towards clearing its site
    const site = mob.structure_site_key
      ? state.structure_sites[mob.structure_site_key]
      : undefined;
    if (site) {
      site.slain += 1;
    }
    log({
      kind: "mobDespawned",
      mob_id,
      mob_type_id: mob.mob_type_id,
      position: mob.position,
      reason: "died",
    });
  }
}
