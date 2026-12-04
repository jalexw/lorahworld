import type { MeleeAttackRequest } from "@/SocketEvents/MeleeAttackRequest";
import { getMobTypeDefinition } from "@/Combat/MobType";
import {
  MELEE_ATTACK_VERTICAL_REACH,
  secondsToTicks,
} from "@/Combat/combat-constants";
import { resolveMeleeStrike } from "@/Combat/melee-modifiers";
import { getPlayerHitboxRadius } from "@/Combat/character-metrics";
import { isTargetInMeleeArc } from "@/Combat/combat-math";
import isValidUuid from "@/isValidUuid";
import isPlayerAlive from "../isPlayerAlive";
import { scaleMeleeDamage } from "@/PlayerStats/stat-modifiers";
import { getMobHitExperience } from "@/SkillTrees/skill-experience";
import { damageMob, damagePlayer } from "./apply-damage";
import { grantSkillExperience } from "./apply-skill-actions";
import {
  getPlayerSkillsForCombat,
  getPlayerStatsForCombat,
  type ICombatSimulationOpts,
} from "./combat-simulation-opts";
import { resolveMeleeAttackStrike } from "./melee-strike-source";
import { isPvpEnabled } from "./apply-set-pvp";
import { arePlayersInSameParty } from "./parties";

/**
 * Resolve one melee swing: everything inside the strike's arc in front of
 * the attacker takes damage — mobs and, where the world's PvP is enabled,
 * other players alike — and the attacker's swing cooldown starts.
 *
 * The strike is the weapon's own (a sword's slash, a stick's plain swing)
 * or a technique bound to it (see melee-strike-source.ts); its damage,
 * reach, arc and cooldown come from the strike registry, tuned by the
 * attacker's passive skills in the strike's tree (`resolveMeleeStrike`)
 * and the damage scaled by their Attack stat. A strike that trains a tree
 * (every sword strike trains swordsmanship, every battleaxe strike
 * axemanship) earns the attacker experience
 * for each mob it wounds. Swings from dead or unspawned players, swings
 * made before the cooldown elapses, and swings the weapon cannot make hit
 * nothing.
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
  const skills = getPlayerSkillsForCombat(state, uid);
  const strike_id = resolveMeleeAttackStrike(state, attack, skills);
  if (!strike_id) {
    return;
  }
  const strike = resolveMeleeStrike(strike_id, skills);
  playerState.melee_ready_tick =
    server_tick + secondsToTicks(strike.cooldown_seconds, config.tickrate);

  const attack_yaw: number = Number.isFinite(attack.yaw) ? attack.yaw : 0;
  const attacker_position = movementData.position;
  const damage: number = scaleMeleeDamage(
    strike.damage,
    getPlayerStatsForCombat(state, uid),
  );
  const training_tree_id = strike.strike.skill_tree_id;

  for (const mob of Object.values(state.mobs)) {
    const definition = getMobTypeDefinition(mob.mob_type_id);
    const inArc: boolean = isTargetInMeleeArc({
      attacker_position,
      attack_yaw,
      target_position: mob.position,
      target_radius: definition.hit_radius,
      range: strike.range,
      arc_radians: strike.arc_radians,
      vertical_reach: MELEE_ATTACK_VERTICAL_REACH,
    });
    if (!inArc) {
      continue;
    }
    const result = damageMob(opts, mob.mob_id, damage, { kind: "player", uid });
    // A strike that trains a tree (a sword's) earns the hit's experience —
    // mobs only, so two players cannot farm levels off each other
    if (result && training_tree_id) {
      grantSkillExperience(
        opts,
        uid,
        training_tree_id,
        getMobHitExperience({
          damage_dealt: result.dealt,
          killed: result.killed,
          mob_max_health: result.max_health,
        }),
      );
    }
  }

  // With PvP disabled the strike passes over the other players, and with
  // it enabled over the striker's party
  const playerTargets: readonly string[] = isPvpEnabled(state) ? opts.livingPlayers : [];
  for (const otherUid of playerTargets) {
    if (otherUid === uid || arePlayersInSameParty(state, uid, otherUid)) {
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
      range: strike.range,
      arc_radians: strike.arc_radians,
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
