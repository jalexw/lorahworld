import type { TCombatEntityRef } from "@/Combat/CombatLogEntry";
import {
  getMobTypeDefinition,
  type MobTypeDefinition,
} from "@/Combat/MobType";
import { getPlayerHitboxCenterHeight } from "@/Combat/character-metrics";
import { mitigateDamageByDefense } from "@/PlayerStats/stat-modifiers";
import { resolveBodyModifiers } from "@/PlayerStats/body-modifiers";
import {
  getPlayerSkillsForCombat,
  getPlayerStatsForCombat,
  type IApplyDamageOpts,
} from "./combat-simulation-opts";
import { startMobFleeing } from "./mob-fleeing";
import { isPlayerInvulnerable } from "./apply-admin-set-game-mode";
import { canSourceHarmPlayer } from "./apply-set-pvp";
import {
  absorbWithBarrier,
  getOutgoingDamageMultiplier,
  getStatusDamageTakenMultiplier,
} from "@/StatusEffects/combat-effects";
import { removeStatusEffect, hasStatusEffect } from "@/StatusEffects/status-effect-instances";
import type { ILorahworldServerGameState } from "../game-state-schema";

/**
 * A blow struck by a player — anyone but themselves — hits harder while
 * they are empowered, and gives them away: concealment ends the moment
 * they wound something.
 */
function strikeFromPlayer(
  state: ILorahworldServerGameState,
  source: TCombatEntityRef,
  target: TCombatEntityRef,
  amount: number,
): number {
  if (source.kind !== "player" || (target.kind === "player" && target.uid === source.uid)) {
    return amount;
  }
  const attacker = state.player_states[source.uid];
  if (!attacker) {
    return amount;
  }
  if (hasStatusEffect(attacker.status_effects, "concealed")) {
    attacker.status_effects = removeStatusEffect(attacker.status_effects, "concealed");
    if (!attacker.status_effects) {
      delete attacker.status_effects;
    }
  }
  return amount * getOutgoingDamageMultiplier(attacker.status_effects);
}

/**
 * Deal damage to a player. Already-dead (or unspawned) players, players
 * in god mode (the admin `/god`) and — where the world's PvP is disabled —
 * blows from another player are ignored, and a killing blow records
 * the death tick, which is what the respawn scheduling in the next tick
 * keys off.
 *
 * `amount` is the raw hit (a swing's or projectile's damage) — stronger
 * from an empowered player; what the player actually loses is that after
 * their Defense stat, their damage-reduction skills (the stamina tree's
 * Hardy) and their stoneskin, less whatever their barrier soaks up, and
 * the logged entry reports the amount that really came off (nothing is
 * logged for a hit the barrier took whole).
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
  if (
    !playerState ||
    !movementData ||
    playerState.health <= 0 ||
    isPlayerInvulnerable(state, uid) ||
    !canSourceHarmPlayer(state, source, uid)
  ) {
    return;
  }
  const struck: number = strikeFromPlayer(state, source, { kind: "player", uid }, amount);
  const softened: number =
    mitigateDamageByDefense(struck, getPlayerStatsForCombat(state, uid)) *
    resolveBodyModifiers(getPlayerSkillsForCombat(state, uid)).damage_taken_multiplier *
    getStatusDamageTakenMultiplier(playerState.status_effects);
  const barrier = absorbWithBarrier(playerState.status_effects, softened);
  if (barrier.absorbed > 0) {
    if (barrier.effects) {
      playerState.status_effects = barrier.effects;
    } else {
      delete playerState.status_effects;
    }
  }
  const mitigated: number = barrier.remaining;
  if (!(mitigated > 0)) {
    return;
  }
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

/** What one hit did to a mob. */
export interface IMobDamageResult {
  /** Health the hit actually took off (never more than the mob had left). */
  dealt: number;
  /** Whether the hit killed it. */
  killed: boolean;
  /** Its maximum health, from its type. */
  max_health: number;
}

/**
 * Deal damage to a mob — more from an empowered player, whose concealment
 * the blow ends — removing it (and logging its death) when its health
 * runs out — or, for a passive mob that survives, sending it running from
 * the source (see mob-fleeing.ts). Unknown mob ids are ignored, so a mob killed earlier in the same
 * tick cannot be damaged twice. Returns what the hit did (null when it
 * struck nothing), which is what a hit's skill experience is worked out
 * from.
 */
export function damageMob(
  opts: IApplyDamageOpts,
  mob_id: string,
  amount: number,
  source: TCombatEntityRef,
): IMobDamageResult | null {
  const { state, log } = opts;
  const mob = state.mobs[mob_id];
  if (!mob) {
    return null;
  }
  const definition: MobTypeDefinition = getMobTypeDefinition(mob.mob_type_id);
  const hit: number = strikeFromPlayer(state, source, { kind: "mob", mob_id }, amount);
  const dealt: number = Math.min(mob.health, Math.max(0, hit));
  const newHealth: number = Math.max(0, mob.health - hit);
  mob.health = newHealth;
  log({
    kind: "entityDamaged",
    target: { kind: "mob", mob_id },
    source,
    amount: hit,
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
    opts.onMobKilled?.(mob, source);
  } else {
    // An animal bolts from whatever hurt it
    startMobFleeing(state, mob, source);
  }
  return { dealt, killed: newHealth <= 0, max_health: definition.max_health };
}
