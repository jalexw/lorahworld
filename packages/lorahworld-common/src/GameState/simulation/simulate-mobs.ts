import {
  getMobTypeDefinition,
  type MobTypeDefinition,
} from "@/Combat/MobType";
import {
  MOB_WANDER_CHANGE_MIN_SECONDS,
  MOB_WANDER_CHANGE_MAX_SECONDS,
  secondsToTicks,
} from "@/Combat/combat-constants";
import {
  MAX_PLAYER_STEP_UP_HEIGHT,
  type TGroundHeightSampler,
} from "@/Terrain/TerrainGeometry";
import { groundSamplerForGameState } from "../ground-sampler";
import { damagePlayer } from "./apply-damage";
import type { ICombatSimulationOpts } from "./combat-simulation-opts";

/**
 * Ground-locked movement for mobs: step horizontally, refusing (or sliding
 * along) rises taller than a player could step up — the same wall rule
 * player movement uses — and snap to the ground height at the destination.
 */
function moveAlongTerrain(
  position: readonly [number, number, number],
  stepX: number,
  stepZ: number,
  sampleGroundHeight: TGroundHeightSampler,
): [number, number, number] {
  const isBlocked = (atX: number, atZ: number): boolean =>
    sampleGroundHeight(atX, atZ) - position[1] > MAX_PLAYER_STEP_UP_HEIGHT;
  let x: number = position[0] + stepX;
  let z: number = position[2] + stepZ;
  if (isBlocked(x, z)) {
    if (!isBlocked(x, position[2])) {
      z = position[2];
    } else if (!isBlocked(position[0], z)) {
      x = position[0];
    } else {
      x = position[0];
      z = position[2];
    }
  }
  return [x, sampleGroundHeight(x, z), z];
}

/**
 * Advance every mob one tick of AI: chase the nearest living player inside
 * the mob type's aggro radius and melee them once in range (on the type's
 * attack cooldown), or wander aimlessly when nobody is close, re-rolling the
 * heading every few seconds. Mobs walk on the terrain and are blocked by
 * anything taller than a player could step up.
 */
export function simulateMobs(opts: ICombatSimulationOpts): void {
  const { state, config, livingPlayers } = opts;
  const mobIds: readonly string[] = Object.keys(state.mobs);
  if (mobIds.length === 0) {
    return;
  }
  const sampleGroundHeight: TGroundHeightSampler = groundSamplerForGameState(
    state,
    config.chunk_size,
  );
  const dt: number = 1 / config.tickrate;
  const server_tick: number = state.server_tick;

  for (const mob_id of mobIds) {
    const mob = state.mobs[mob_id];
    if (!mob) {
      continue;
    }
    const definition: MobTypeDefinition = getMobTypeDefinition(mob.mob_type_id);

    // Aggro: chase the nearest living player within the aggro radius
    let targetUid: string | undefined;
    let targetPosition: [number, number, number] | undefined;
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
        targetUid = uid;
        targetPosition = playerMovement.position;
      }
    }

    let moveYaw: number | null = null;
    let moveSpeed: number = 0;
    if (targetUid && targetPosition) {
      mob.target_uid = targetUid;
      const dx: number = targetPosition[0] - mob.position[0];
      const dz: number = targetPosition[2] - mob.position[2];
      const horizontalDistance: number = Math.hypot(dx, dz);
      mob.facing_yaw = Math.atan2(dx, dz);
      if (horizontalDistance <= definition.attack_range) {
        if (
          typeof mob.next_attack_tick !== "number" ||
          server_tick >= mob.next_attack_tick
        ) {
          damagePlayer(opts, targetUid, definition.attack_damage, {
            kind: "mob",
            mob_id,
          });
          mob.next_attack_tick =
            server_tick +
            secondsToTicks(
              definition.attack_cooldown_seconds,
              config.tickrate,
            );
        }
      } else {
        moveYaw = mob.facing_yaw;
        moveSpeed = definition.move_speed;
      }
    } else {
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
      moveYaw = mob.wander_yaw;
      moveSpeed = definition.wander_speed;
      mob.facing_yaw = mob.wander_yaw;
    }

    const previous: [number, number, number] = mob.position;
    let next: [number, number, number];
    if (moveYaw !== null && moveSpeed > 0) {
      next = moveAlongTerrain(
        previous,
        Math.sin(moveYaw) * moveSpeed * dt,
        Math.cos(moveYaw) * moveSpeed * dt,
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
