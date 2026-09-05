import type { MeleeAttackRequest } from "@/SocketEvents/MeleeAttackRequest";
import { getMobTypeDefinition } from "@/Combat/MobType";
import {
  MELEE_ATTACK_DAMAGE,
  MELEE_ATTACK_RANGE,
  MELEE_ATTACK_ARC_RADIANS,
  MELEE_ATTACK_VERTICAL_REACH,
  MELEE_ATTACK_COOLDOWN_SECONDS,
  secondsToTicks,
} from "@/Combat/combat-constants";
import { getPlayerHitboxRadius } from "@/Combat/character-metrics";
import { isTargetInMeleeArc } from "@/Combat/combat-math";
import isValidUuid from "@/isValidUuid";
import isPlayerAlive from "../isPlayerAlive";
import { scaleMeleeDamage } from "@/PlayerStats/stat-modifiers";
import { damageMob, damagePlayer } from "./apply-damage";
import {
  getPlayerStatsForCombat,
  type ICombatSimulationOpts,
} from "./combat-simulation-opts";

/**
 * Resolve one melee swing: everything inside the arc in front of the
 * attacker takes damage — mobs and other players alike — and the attacker's
 * swing cooldown starts. The swing deals the shared melee damage scaled by
 * the attacker's Attack stat. Swings from dead or unspawned players, and swings
 * made before the cooldown elapses, hit nothing.
 *
 * A malformed request throws (the caller validated it against the wire
 * schema); an out-of-turn or ineffective swing is simply ignored.
 */
export function resolveMeleeAttack(
  opts: ICombatSimulationOpts,
  attack: MeleeAttackRequest,
): void {
  const { state, config } = opts;
  if (attack.type !== "meleeAttack") {
    throw new TypeError(
      "Invalid request instance for melee attack! type !== 'meleeAttack'",
    );
  }
  const uid: string = attack.uid;
  if (!isValidUuid(uid)) {
    throw new TypeError("Invalid user ID for melee attack!");
  }
  // Dead / unspawned attackers swing at nothing
  if (!isPlayerAlive(state, uid)) {
    return;
  }
  const playerState = state.player_states[uid];
  const movementData = state.player_positions[uid];
  if (!playerState || !movementData) {
    return;
  }
  const server_tick: number = state.server_tick;
  if (
    typeof playerState.melee_ready_tick === "number" &&
    server_tick < playerState.melee_ready_tick
  ) {
    return;
  }
  playerState.melee_ready_tick =
    server_tick +
    secondsToTicks(MELEE_ATTACK_COOLDOWN_SECONDS, config.tickrate);

  const attack_yaw: number = Number.isFinite(attack.yaw) ? attack.yaw : 0;
  const attacker_position = movementData.position;
  const damage: number = scaleMeleeDamage(
    MELEE_ATTACK_DAMAGE,
    getPlayerStatsForCombat(state, uid),
  );

  for (const mob of Object.values(state.mobs)) {
    const definition = getMobTypeDefinition(mob.mob_type_id);
    const inArc: boolean = isTargetInMeleeArc({
      attacker_position,
      attack_yaw,
      target_position: mob.position,
      target_radius: definition.hit_radius,
      range: MELEE_ATTACK_RANGE,
      arc_radians: MELEE_ATTACK_ARC_RADIANS,
      vertical_reach: MELEE_ATTACK_VERTICAL_REACH,
    });
    if (inArc) {
      damageMob(opts, mob.mob_id, damage, {
        kind: "player",
        uid,
      });
    }
  }

  for (const otherUid of opts.livingPlayers) {
    if (otherUid === uid) {
      continue;
    }
    const otherMovement = state.player_positions[otherUid];
    if (!otherMovement) {
      continue;
    }
    const inArc: boolean = isTargetInMeleeArc({
      attacker_position,
      attack_yaw,
      target_position: otherMovement.position,
      // The target's hitbox scales with how tall their character is drawn
      target_radius: getPlayerHitboxRadius(state.player_appearances[otherUid]),
      range: MELEE_ATTACK_RANGE,
      arc_radians: MELEE_ATTACK_ARC_RADIANS,
      vertical_reach: MELEE_ATTACK_VERTICAL_REACH,
    });
    if (inArc) {
      damagePlayer(opts, otherUid, damage, {
        kind: "player",
        uid,
      });
    }
  }
}

export default resolveMeleeAttack;
