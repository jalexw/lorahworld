import { getMobTypeDefinition } from "@/Combat/MobType";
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
import { worldCollisionForGameState } from "../ground-sampler";
import type { ICombatSimulationOpts } from "./combat-simulation-opts";
import { applyProjectileImpact, leaveProjectileDrop } from "./projectile-impact";
import { isPvpEnabled } from "./apply-set-pvp";
import { arePlayersInSameParty } from "./parties";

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
 * lying where it landed (`drop_item_type_id`). Where the world's PvP is
 * disabled, a damaging projectile a player launched flies straight through
 * the other players, as a buffing one flies through mobs.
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
  const pvp: boolean = isPvpEnabled(state);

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

    // With PvP disabled, a player's damaging projectile flies through
    // the other players
    const players: readonly string[] =
      !pvp && projectile.impact.kind === "damage" && projectile.owner.kind === "player"
        ? []
        : livingPlayers;
    for (const otherUid of players) {
      // Casters are immune to their own projectiles
      if (isSameCombatEntity(projectile.owner, { kind: "player", uid: otherUid })) {
        continue;
      }
      // ...and a party member's damaging one flies through them
      if (
        projectile.impact.kind === "damage" &&
        projectile.owner.kind === "player" &&
        arePlayersInSameParty(state, projectile.owner.uid, otherUid)
      ) {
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
