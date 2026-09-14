import {
  getMobTypeDefinition,
  type MobTypeDefinition,
} from "@/Combat/MobType";
import type { ServerMobState } from "@/Combat/ServerMobState";
import {
  MOB_WANDER_CHANGE_MIN_SECONDS,
  MOB_WANDER_CHANGE_MAX_SECONDS,
  secondsToTicks,
} from "@/Combat/combat-constants";
import { STRUCTURE_GUARD_LEASH_RADIUS } from "@/Structures/structure-constants";
import type { TGroundHeightSampler } from "@/Terrain/TerrainGeometry";
import { groundSamplerForGameState } from "../ground-sampler";
import { damagePlayer } from "./apply-damage";
import type { ICombatSimulationOpts } from "./combat-simulation-opts";
import { horizontalDistance, moveAlongTerrain, yawTowards } from "./mob-movement";
import { launchMobProjectile } from "./mob-ranged-attack";

/** Where a mob wants to go this tick, and how fast. */
interface IMobIntent {
  yaw: number | null;
  speed: number;
}

/** The nearest living player inside the mob's aggro radius, if any. */
function findAggroTarget(
  opts: ICombatSimulationOpts,
  mob: ServerMobState,
  definition: MobTypeDefinition,
): { uid: string; position: [number, number, number] } | null {
  const { state, livingPlayers } = opts;
  let nearest: { uid: string; position: [number, number, number] } | null = null;
  let nearestDistance: number = Infinity;
  for (const uid of livingPlayers) {
    const playerMovement = state.player_positions[uid];
    if (!playerMovement) {
      continue;
    }
    const distance: number = Math.hypot(
      playerMovement.position[0] - mob.position[0],
      playerMovement.position[1] - mob.position[1],
      playerMovement.position[2] - mob.position[2],
    );
    if (distance <= definition.aggro_radius && distance < nearestDistance) {
      nearestDistance = distance;
      nearest = { uid, position: playerMovement.position };
    }
  }
  return nearest;
}

function isAttackReady(mob: ServerMobState, server_tick: number): boolean {
  return (
    typeof mob.next_attack_tick !== "number" || server_tick >= mob.next_attack_tick
  );
}

/**
 * Engage a target: melee mobs close to attack range and swing; ranged mobs
 * close to their attack range, fire, and back off from anyone inside their
 * keep distance. Either way the mob faces its target.
 */
function engageTarget(
  opts: ICombatSimulationOpts,
  mob: ServerMobState,
  definition: MobTypeDefinition,
  target: { uid: string; position: [number, number, number] },
): IMobIntent {
  const { config, state } = opts;
  const server_tick: number = state.server_tick;
  mob.target_uid = target.uid;
  mob.facing_yaw = yawTowards(mob.position, target.position);
  const distance: number = horizontalDistance(mob.position, target.position);
  const ranged = definition.ranged_attack;
  if (distance <= definition.attack_range && isAttackReady(mob, server_tick)) {
    if (ranged) {
      launchMobProjectile(opts, mob, definition, ranged, target.uid);
    } else {
      damagePlayer(opts, target.uid, definition.attack_damage, {
        kind: "mob",
        mob_id: mob.mob_id,
      });
    }
    mob.next_attack_tick =
      server_tick +
      secondsToTicks(definition.attack_cooldown_seconds, config.tickrate);
  }
  if (ranged && distance < ranged.keep_distance) {
    // Too close for comfort: back away, still facing the target
    return { yaw: mob.facing_yaw + Math.PI, speed: definition.move_speed };
  }
  if (distance > definition.attack_range) {
    return { yaw: mob.facing_yaw, speed: definition.move_speed };
  }
  return { yaw: null, speed: 0 };
}

/**
 * Wander aimlessly, re-rolling the heading every few seconds — except that
 * a structure's guard that has strayed past its leash heads home instead.
 */
function wander(
  opts: ICombatSimulationOpts,
  mob: ServerMobState,
  definition: MobTypeDefinition,
): IMobIntent {
  const { config, state } = opts;
  const server_tick: number = state.server_tick;
  delete mob.target_uid;
  if (server_tick >= mob.next_wander_tick) {
    mob.wander_yaw = Math.random() * Math.PI * 2;
    const wanderSeconds: number =
      MOB_WANDER_CHANGE_MIN_SECONDS +
      Math.random() *
        (MOB_WANDER_CHANGE_MAX_SECONDS - MOB_WANDER_CHANGE_MIN_SECONDS);
    mob.next_wander_tick =
      server_tick + secondsToTicks(wanderSeconds, config.tickrate);
  }
  if (
    mob.home_position &&
    horizontalDistance(mob.position, mob.home_position) > STRUCTURE_GUARD_LEASH_RADIUS
  ) {
    mob.wander_yaw = yawTowards(mob.position, mob.home_position);
  }
  mob.facing_yaw = mob.wander_yaw;
  return { yaw: mob.wander_yaw, speed: definition.wander_speed };
}

/**
 * Advance every mob one tick of AI: chase the nearest living player inside
 * the mob type's aggro radius and attack them once in range (on the type's
 * attack cooldown) — a melee swing, or for ranged mobs a projectile — or
 * wander aimlessly when nobody is close, re-rolling the heading every few
 * seconds (a structure's guard never wanders far from its post). Mobs walk
 * on the terrain and are blocked by anything taller than a player could
 * step up.
 */
export function simulateMobs(opts: ICombatSimulationOpts): void {
  const { state, config } = opts;
  const mobIds: readonly string[] = Object.keys(state.mobs);
  if (mobIds.length === 0) {
    return;
  }
  const sampleGroundHeight: TGroundHeightSampler = groundSamplerForGameState(
    state,
    config.chunk_size,
  );
  const dt: number = 1 / config.tickrate;

  for (const mob_id of mobIds) {
    const mob = state.mobs[mob_id];
    if (!mob) {
      continue;
    }
    const definition: MobTypeDefinition = getMobTypeDefinition(mob.mob_type_id);
    const target = findAggroTarget(opts, mob, definition);
    const intent: IMobIntent = target
      ? engageTarget(opts, mob, definition, target)
      : wander(opts, mob, definition);

    const previous: [number, number, number] = mob.position;
    let next: [number, number, number];
    if (intent.yaw !== null && intent.speed > 0) {
      next = moveAlongTerrain(
        previous,
        Math.sin(intent.yaw) * intent.speed * dt,
        Math.cos(intent.yaw) * intent.speed * dt,
        sampleGroundHeight,
      );
    } else {
      // Stationary mobs stay glued to the ground under them
      next = [
        previous[0],
        sampleGroundHeight(previous[0], previous[2]),
        previous[2],
      ];
    }
    mob.velocity = [
      (next[0] - previous[0]) / dt,
      0,
      (next[2] - previous[2]) / dt,
    ];
    mob.position = next;
  }
}

export default simulateMobs;
