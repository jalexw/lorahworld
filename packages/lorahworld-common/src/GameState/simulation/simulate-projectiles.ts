import type { TCombatEntityRef } from "@/Combat/CombatLogEntry";
import { getMobTypeDefinition } from "@/Combat/MobType";
import type { ServerProjectileState } from "@/Combat/ServerProjectileState";
import {
  getPlayerHitboxRadius,
  getPlayerHitboxCenterHeight,
} from "@/Combat/character-metrics";
import { distancePointToSegment } from "@/Combat/combat-math";
import { isSameCombatEntity } from "@/Combat/CombatEntityRef";
import type { IWorldCollision } from "@/physics/collision/WorldCollision";
import {
  floorHeightBelow,
  segmentSolidEntry,
  type ISegmentSolidEntry,
} from "@/physics/collision/point-queries";
import { stepProjectileFlight } from "@/Combat/projectile-flight";
import {
  getEnchantmentExperience,
  getHealingExperience,
  getMobHitExperience,
} from "@/SkillTrees/skill-experience";
import { worldCollisionForGameState } from "../ground-sampler";
import { damageMob, damagePlayer } from "./apply-damage";
import { healMob, healPlayer } from "./apply-healing";
import { grantSkillExperience } from "./apply-skill-actions";
import type { ICombatSimulationOpts } from "./combat-simulation-opts";
import { spawnDroppedItem } from "./dropped-items";
import {
  grantMobStatusEffects,
  grantPlayerStatusEffects,
  type IStatusEffectCaster,
} from "./status-effects";

/** Who launched a projectile, as the effects it lays are credited (already stretched at the cast). */
function projectileEffectCaster(projectile: ServerProjectileState): IStatusEffectCaster {
  return {
    source: projectile.owner,
    duration_multiplier: 1,
    ...(projectile.skill_tree_id ? { skill_tree_id: projectile.skill_tree_id } : {}),
  };
}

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

/**
 * Land a projectile's impact on the entity it struck: its damage (and any
 * debuffs it lays on a mob that survives), its healing, or its buffs (on a
 * player — a buffing projectile never strikes a mob).
 */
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
        const result = damageMob(opts, target.mob_id, impact.amount, source);
        if (result && !result.killed && impact.effects) {
          grantMobStatusEffects(opts, target.mob_id, impact.effects, projectileEffectCaster(projectile));
        }
        // A projectile that trains a skill tree (an arrow: archery; a
        // fireball: fire magic) earns its owner the hit's experience — mobs
        // only, so two players cannot farm levels off each other
        if (result && projectile.skill_tree_id && source.kind === "player") {
          grantSkillExperience(
            opts,
            source.uid,
            projectile.skill_tree_id,
            getMobHitExperience({
              damage_dealt: result.dealt,
              killed: result.killed,
              mob_max_health: result.max_health,
            }),
          );
        }
      } else {
        damagePlayer(opts, target.uid, impact.amount, source);
      }
      return;
    case "heal":
      if (target.kind === "mob") {
        healMob(opts, target.mob_id, impact.amount, source);
      } else {
        const restored: number = healPlayer(opts, target.uid, impact.amount, source);
        // A healing projectile that trains a tree (a healing orb: life
        // magic) earns its owner the health it restored to a player —
        // healing a mob earns nothing
        if (projectile.skill_tree_id && source.kind === "player") {
          grantSkillExperience(
            opts,
            source.uid,
            projectile.skill_tree_id,
            getHealingExperience(restored),
          );
        }
      }
      return;
    case "buff": {
      if (target.kind !== "player") {
        return;
      }
      const seconds: number = grantPlayerStatusEffects(
        opts,
        target.uid,
        impact.effects,
        projectileEffectCaster(projectile),
      );
      // Enchanting a player trains the school (mobs are never buffed)
      if (projectile.skill_tree_id && source.kind === "player") {
        grantSkillExperience(
          opts,
          source.uid,
          projectile.skill_tree_id,
          getEnchantmentExperience(seconds),
        );
      }
      return;
    }
    default: {
      const _exhaustive: never = impact;
      void _exhaustive;
    }
  }
}

/**
 * A projectile that leaves an item where it strikes the ground (a missed
 * arrow) drops it there for anyone to pick up. Without an inventory log to
 * announce it on (a combat-only test), it simply vanishes.
 */
function leaveProjectileDrop(
  opts: ICombatSimulationOpts,
  projectile: ServerProjectileState,
  position: [number, number, number],
): void {
  if (!projectile.drop_item_type_id || !opts.logInventory) {
    return;
  }
  spawnDroppedItem(
    {
      state: opts.state,
      config: opts.config,
      logger: opts.logger,
      livingPlayers: opts.livingPlayers,
      log: opts.logInventory,
    },
    {
      item_type_id: projectile.drop_item_type_id,
      quantity: 1,
      position,
      velocity: [0, 0, 0],
      origin: "projectile",
      ...(projectile.owner.kind === "player"
        ? { dropped_by_uid: projectile.owner.uid }
        : {}),
    },
  );
}

/**
 * Fly every projectile one tick along its path — a straight line, arcing
 * down under the projectile's `gravity` when it has any — and resolve
 * what it runs into. Each projectile's travel for the tick is swept against
 * entity hitboxes rather than point-tested at its destination, so a fast
 * projectile cannot tunnel through a target between ticks; projectiles also
 * burst on terrain and blocks (under an overhang as readily as on open
 * ground) and fizzle out once their lifetime elapses.
 *
 * The impact (damage or healing) and hit radius come from the projectile
 * itself (copied from the casting spell, or the drawn bow, when it
 * spawned), so this is identical for every projectile: a healing orb
 * bursts on the first entity it touches exactly like a fireball or an
 * arrow, it just mends instead of wounding. An arrow that misses is left
 * lying where it landed (`drop_item_type_id`).
 */
export function simulateProjectiles(opts: ICombatSimulationOpts): void {
  const { state, config, livingPlayers } = opts;
  const projectileIds: readonly string[] = Object.keys(state.projectiles);
  if (projectileIds.length === 0) {
    return;
  }
  const world: IWorldCollision = worldCollisionForGameState(state, config.chunk_size);
  const dt: number = 1 / config.tickrate;
  const server_tick: number = state.server_tick;

  for (const projectile_id of projectileIds) {
    const projectile = state.projectiles[projectile_id];
    if (!projectile) {
      continue;
    }
    const from: [number, number, number] = projectile.position;
    const flight = stepProjectileFlight(
      from,
      projectile.velocity,
      projectile.gravity ?? 0,
      dt,
    );
    const to: [number, number, number] = flight.position;
    // Where this tick's travel first runs into terrain or a block: nothing
    // behind that point can be struck
    const solid: ISegmentSolidEntry | null = segmentSolidEntry(world, from, to);
    const reach: number = solid ? solid.entry : Infinity;

    // Sweep the per-tick travel segment against entity hitboxes and keep
    // the earliest hit so a projectile cannot pass through one target to
    // strike another behind it.
    let hit: {
      t: number;
      position: [number, number, number];
      apply: () => void;
    } | null = null;

    // A buffing projectile flies through mobs to the first player
    const mobs = projectile.impact.kind === "buff" ? [] : Object.values(state.mobs);
    for (const mob of mobs) {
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
        t <= reach &&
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
        t <= reach &&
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

    // Terrain or block impact: it bursts at the last point still in the
    // open — the ground, a wall's face, a ceiling — and a missed arrow
    // drops to the floor beneath that point (under a lintel, not on it)
    if (solid) {
      delete state.projectiles[projectile_id];
      const impact: [number, number, number] = pointAlongSegment(from, to, solid.clear);
      opts.log({
        kind: "projectileRemoved",
        projectile_id,
        position: impact,
        reason: "hit",
      });
      leaveProjectileDrop(opts, projectile, [
        impact[0],
        floorHeightBelow(world, impact[0], impact[2], impact[1]),
        impact[2],
      ]);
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
    projectile.velocity = flight.velocity;
  }
}

export default simulateProjectiles;
