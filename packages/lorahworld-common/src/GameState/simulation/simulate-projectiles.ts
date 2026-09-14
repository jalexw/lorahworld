import type { TCombatEntityRef } from "@/Combat/CombatLogEntry";
import { getMobTypeDefinition } from "@/Combat/MobType";
import type { ServerProjectileState } from "@/Combat/ServerProjectileState";
import {
  getPlayerHitboxRadius,
  getPlayerHitboxCenterHeight,
} from "@/Combat/character-metrics";
import { distancePointToSegment } from "@/Combat/combat-math";
import { isSameCombatEntity } from "@/Combat/CombatEntityRef";
import type { TGroundHeightSampler } from "@/Terrain/TerrainGeometry";
import { groundSamplerForGameState } from "../ground-sampler";
import { damageMob, damagePlayer } from "./apply-damage";
import { healMob, healPlayer } from "./apply-healing";
import type { ICombatSimulationOpts } from "./combat-simulation-opts";

function pointAlongSegment(
  from: readonly [number, number, number],
  to: readonly [number, number, number],
  t: number,
): [number, number, number] {
  return [
    from[0] + (to[0] - from[0]) * t,
    from[1] + (to[1] - from[1]) * t,
    from[2] + (to[2] - from[2]) * t,
  ];
}

/** Land a projectile's impact — its damage or healing — on the entity it struck. */
function applyProjectileImpact(
  opts: ICombatSimulationOpts,
  projectile: ServerProjectileState,
  target: TCombatEntityRef,
): void {
  const source: TCombatEntityRef = projectile.owner;
  const { impact } = projectile;
  switch (impact.kind) {
    case "damage":
      if (target.kind === "mob") {
        damageMob(opts, target.mob_id, impact.amount, source);
      } else {
        damagePlayer(opts, target.uid, impact.amount, source);
      }
      return;
    case "heal":
      if (target.kind === "mob") {
        healMob(opts, target.mob_id, impact.amount, source);
      } else {
        healPlayer(opts, target.uid, impact.amount, source);
      }
      return;
    default: {
      const _exhaustive: never = impact;
      void _exhaustive;
    }
  }
}

/**
 * Fly every projectile one tick along its straight-line path and resolve
 * what it runs into. Each projectile's travel for the tick is swept against
 * entity hitboxes rather than point-tested at its destination, so a fast
 * projectile cannot tunnel through a target between ticks; projectiles also
 * burst on terrain and fizzle out once their lifetime elapses.
 *
 * The impact (damage or healing) and hit radius come from the projectile
 * itself (copied from the casting spell when it spawned), so this is
 * identical for every spell: a healing orb bursts on the first entity it
 * touches exactly like a fireball, it just mends instead of wounding.
 */
export function simulateProjectiles(opts: ICombatSimulationOpts): void {
  const { state, config, livingPlayers } = opts;
  const projectileIds: readonly string[] = Object.keys(state.projectiles);
  if (projectileIds.length === 0) {
    return;
  }
  const sampleGroundHeight: TGroundHeightSampler = groundSamplerForGameState(
    state,
    config.chunk_size,
  );
  const dt: number = 1 / config.tickrate;
  const server_tick: number = state.server_tick;

  for (const projectile_id of projectileIds) {
    const projectile = state.projectiles[projectile_id];
    if (!projectile) {
      continue;
    }
    const from: [number, number, number] = projectile.position;
    const to: [number, number, number] = [
      from[0] + projectile.velocity[0] * dt,
      from[1] + projectile.velocity[1] * dt,
      from[2] + projectile.velocity[2] * dt,
    ];

    // Sweep the per-tick travel segment against entity hitboxes and keep
    // the earliest hit so a projectile cannot pass through one target to
    // strike another behind it.
    let hit: {
      t: number;
      position: [number, number, number];
      apply: () => void;
    } | null = null;

    for (const mob of Object.values(state.mobs)) {
      // A mob's own ranged attack never strikes it
      if (isSameCombatEntity(projectile.owner, { kind: "mob", mob_id: mob.mob_id })) {
        continue;
      }
      const definition = getMobTypeDefinition(mob.mob_type_id);
      const center: [number, number, number] = [
        mob.position[0],
        mob.position[1] + definition.hitbox_center_height,
        mob.position[2],
      ];
      const { distance, t } = distancePointToSegment(center, from, to);
      if (
        distance <= projectile.hit_radius + definition.hit_radius &&
        (!hit || t < hit.t)
      ) {
        const mob_id: string = mob.mob_id;
        hit = {
          t,
          position: pointAlongSegment(from, to, t),
          apply: () =>
            applyProjectileImpact(opts, projectile, { kind: "mob", mob_id }),
        };
      }
    }

    for (const otherUid of livingPlayers) {
      // Casters are immune to their own projectiles
      if (isSameCombatEntity(projectile.owner, { kind: "player", uid: otherUid })) {
        continue;
      }
      const otherMovement = state.player_positions[otherUid];
      if (!otherMovement) {
        continue;
      }
      // The target's hitbox scales with how tall their character is drawn
      const otherAppearance = state.player_appearances[otherUid];
      const center: [number, number, number] = [
        otherMovement.position[0],
        otherMovement.position[1] + getPlayerHitboxCenterHeight(otherAppearance),
        otherMovement.position[2],
      ];
      const { distance, t } = distancePointToSegment(center, from, to);
      if (
        distance <=
          projectile.hit_radius + getPlayerHitboxRadius(otherAppearance) &&
        (!hit || t < hit.t)
      ) {
        hit = {
          t,
          position: pointAlongSegment(from, to, t),
          apply: () =>
            applyProjectileImpact(opts, projectile, {
              kind: "player",
              uid: otherUid,
            }),
        };
      }
    }

    if (hit) {
      delete state.projectiles[projectile_id];
      hit.apply();
      opts.log({
        kind: "projectileRemoved",
        projectile_id,
        position: hit.position,
        reason: "hit",
      });
      continue;
    }

    // Terrain impact: the sampler reports the highest surface, so flying
    // into a cliff face reads as the destination sinking below ground.
    const groundHeight: number = sampleGroundHeight(to[0], to[2]);
    if (to[1] <= groundHeight) {
      delete state.projectiles[projectile_id];
      opts.log({
        kind: "projectileRemoved",
        projectile_id,
        position: [to[0], Math.max(to[1], groundHeight), to[2]],
        reason: "hit",
      });
      continue;
    }

    if (server_tick >= projectile.expires_at_tick) {
      delete state.projectiles[projectile_id];
      opts.log({
        kind: "projectileRemoved",
        projectile_id,
        position: to,
        reason: "expired",
      });
      continue;
    }

    projectile.position = to;
  }
}

export default simulateProjectiles;
