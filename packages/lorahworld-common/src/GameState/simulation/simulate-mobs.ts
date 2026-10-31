import {
  getMobTypeDefinition,
  type MobTypeDefinition,
} from "@/Combat/MobType";
import type { ServerMobState } from "@/Combat/ServerMobState";
import { secondsToTicks } from "@/Combat/combat-constants";
import type { IWorldCollision } from "@/physics/collision/WorldCollision";
import { worldCollisionForGameState } from "../ground-sampler";
import { damagePlayer } from "./apply-damage";
import type { ICombatSimulationOpts } from "./combat-simulation-opts";
import {
  horizontalDistance,
  mobStandingHeight,
  moveAlongTerrain,
  settleMobHeight,
  yawTowards,
} from "./mob-movement";
import { launchMobProjectile } from "./mob-ranged-attack";
import { wander, type IMobIntent } from "./mob-wander";
import { getMobFleeHeading } from "./mob-fleeing";
import { hasLineOfSight, SIGHT_TARGET_HEIGHT } from "./mob-sight";
import {
  getMobMovementMultiplier,
  isConcealed,
  isMobBound,
} from "@/StatusEffects/combat-effects";
import { retaliateWithFlameWard } from "./status-effects/flame-ward";

/**
 * Whether a mob may set on a player it is not already chasing. In a
 * dungeon a monster must see them (walls hide players); elsewhere being
 * inside the aggro radius is enough. A player the mob is already chasing
 * is never lost behind a corner.
 */
function maySetOn(
  opts: ICombatSimulationOpts,
  mob: ServerMobState,
  definition: MobTypeDefinition,
  uid: string,
  position: readonly [number, number, number],
  world: () => IWorldCollision,
): boolean {
  if (!opts.state.dungeon || mob.target_uid === uid) {
    return true;
  }
  return hasLineOfSight(
    world(),
    [mob.position[0], mob.position[1] + definition.hitbox_center_height, mob.position[2]],
    [position[0], position[1] + SIGHT_TARGET_HEIGHT, position[2]],
  );
}

/**
 * The nearest living player inside the mob's aggro radius, if any. A
 * player whose mana is concealed cannot be sensed at all — not even by a
 * mob already after them, which loses them.
 */
function findAggroTarget(
  opts: ICombatSimulationOpts,
  mob: ServerMobState,
  definition: MobTypeDefinition,
): { uid: string; position: [number, number, number] } | null {
  const { state, livingPlayers } = opts;
  let collision: IWorldCollision | null = null;
  const world = (): IWorldCollision =>
    (collision ??= worldCollisionForGameState(state, opts.config.chunk_size));
  let nearest: { uid: string; position: [number, number, number] } | null = null;
  let nearestDistance: number = Infinity;
  for (const uid of livingPlayers) {
    const playerMovement = state.player_positions[uid];
    if (!playerMovement || isConcealed(state.player_states[uid]?.status_effects)) {
      continue;
    }
    const distance: number = Math.hypot(
      playerMovement.position[0] - mob.position[0],
      playerMovement.position[1] - mob.position[1],
      playerMovement.position[2] - mob.position[2],
    );
    if (
      distance <= definition.aggro_radius &&
      distance < nearestDistance &&
      maySetOn(opts, mob, definition, uid, playerMovement.position, world)
    ) {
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
 * The damage a mob's swing deals a target this far away, or null if it
 * fires instead: a melee mob always swings; a ranged one only within its
 * `melee` reach, if it has one.
 */
function meleeDamageAt(definition: MobTypeDefinition, distance: number): number | null {
  const ranged = definition.ranged_attack;
  if (!ranged) {
    return definition.attack_damage;
  }
  return ranged.melee && distance <= ranged.melee.range ? ranged.melee.damage : null;
}

/**
 * Engage a target: melee mobs close to attack range and swing; ranged mobs
 * close to their attack range, fire (or swing at anyone inside their melee
 * reach, if they have one), and back off from anyone inside their keep
 * distance. Either way the mob faces its target.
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
    const meleeDamage: number | null = meleeDamageAt(definition, distance);
    if (meleeDamage === null && ranged) {
      launchMobProjectile(opts, mob, definition, ranged, target.uid);
    } else {
      damagePlayer(opts, target.uid, meleeDamage ?? definition.attack_damage, {
        kind: "mob",
        mob_id: mob.mob_id,
      });
      // Striking a warded player burns
      retaliateWithFlameWard(opts, target.uid, mob.mob_id);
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
 * What a mob does this tick. A hostile mob chases the nearest living player
 * inside its aggro radius (see {@link engageTarget}) or wanders; a passive
 * one (an animal) runs from whatever last hurt it until it calms down, and
 * otherwise wanders — grazing now and then — paying players no mind.
 */
function decideMobIntent(
  opts: ICombatSimulationOpts,
  mob: ServerMobState,
  definition: MobTypeDefinition,
): IMobIntent {
  // Held fast by a binding: no moving, attacking or fleeing until it fades
  if (isMobBound(mob.status_effects)) {
    return { yaw: null, speed: 0 };
  }
  // Staked to the ground (a training dummy): it never turns, flees or
  // wanders — it faces the way it was posted
  if (definition.stationary) {
    delete mob.target_uid;
    delete mob.fleeing;
    return { yaw: null, speed: 0 };
  }
  if (definition.temperament === "passive") {
    delete mob.target_uid;
    const fleeYaw: number | null = getMobFleeHeading(opts, mob);
    if (fleeYaw !== null) {
      mob.facing_yaw = fleeYaw;
      return { yaw: fleeYaw, speed: definition.move_speed };
    }
    return wander(opts, mob, definition);
  }
  const target = findAggroTarget(opts, mob, definition);
  return target
    ? engageTarget(opts, mob, definition, target)
    : wander(opts, mob, definition);
}

/**
 * Advance every mob one tick of AI: a bound mob stands fast and a chilled
 * one moves slower (see `@/StatusEffects`); a hostile mob chases the
 * nearest living player its senses reach inside its type's aggro radius and attacks them once in range (on
 * the type's attack cooldown) — a melee swing, or for ranged mobs a
 * projectile — or wanders aimlessly when nobody is close, re-rolling the
 * heading every few seconds (a structure's guard never wanders far from its
 * post); a passive mob wanders and grazes, and bolts from whatever hurts it.
 * Mobs walk on the terrain and the blocks, under overhangs as well as
 * over the open ground, and are blocked by anything taller than a player
 * could step up or too low to stand under.
 */
export function simulateMobs(opts: ICombatSimulationOpts): void {
  const { state, config } = opts;
  const mobIds: readonly string[] = Object.keys(state.mobs);
  if (mobIds.length === 0) {
    return;
  }
  const world: IWorldCollision = worldCollisionForGameState(state, config.chunk_size);
  const dt: number = 1 / config.tickrate;

  for (const mob_id of mobIds) {
    const mob = state.mobs[mob_id];
    if (!mob) {
      continue;
    }
    const definition: MobTypeDefinition = getMobTypeDefinition(mob.mob_type_id);
    const decided: IMobIntent = decideMobIntent(opts, mob, definition);
    // A chilled mob drags its feet (a bound one has already stopped)
    const intent: IMobIntent = {
      yaw: decided.yaw,
      speed: decided.speed * getMobMovementMultiplier(mob.status_effects),
    };

    const previous: [number, number, number] = mob.position;
    const height: number = mobStandingHeight(definition);
    let next: [number, number, number];
    if (intent.yaw !== null && intent.speed > 0) {
      next = moveAlongTerrain(
        previous,
        Math.sin(intent.yaw) * intent.speed * dt,
        Math.cos(intent.yaw) * intent.speed * dt,
        world,
        height,
      );
    } else {
      // Stationary mobs stay glued to the floor under them
      next = [
        previous[0],
        settleMobHeight(world, previous[0], previous[2], previous[1], height),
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
