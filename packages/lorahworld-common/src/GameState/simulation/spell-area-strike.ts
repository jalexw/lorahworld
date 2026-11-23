// spell-area-strike.ts
//
// A spell that strikes every mob round a point at once — lightning called
// down where the caster aims, a quake at their own feet. The point is found
// by casting the aim out from the caster's chest: the first mob it passes
// close enough to strike, or the first wall or ground it meets, within the
// spell's range; aimed at the open sky, it lands on the floor beneath the
// end of its range. Mobs only — a strike never wounds a player. A strike
// with a knockback throws every mob it leaves standing back from the point
// (a gust from the caster's feet); one with a pull drags them in towards it
// (a gravity well).

import { getMobTypeDefinition } from "@/Combat/MobType";
import type { SpellAreaStrikeConfig, SpellDefinition } from "@/Combat/Spell";
import type { TCombatEntityRef } from "@/Combat/CombatEntityRef";
import { aimDirection, distancePointToSegment } from "@/Combat/combat-math";
import type { IWorldCollision } from "@/physics/collision/WorldCollision";
import { floorHeightBelow, segmentSolidEntry } from "@/physics/collision/point-queries";
import { scaleSpellDamage } from "@/PlayerStats/stat-modifiers";
import type { ILorahworldServerGameState } from "../game-state-schema";
import { worldCollisionForGameState } from "../ground-sampler";
import type { ICombatSimulationOpts } from "./combat-simulation-opts";
import {
  clampAimPitch,
  getPlayerProjectileOrigin,
  sanitizeAimYaw,
} from "./player-projectile-origin";
import type { ISpellCaster } from "./spell-effects";
import { knockMobBack, pullMobTowards } from "./mob-knockback";
import { strikeMobWithSpell } from "./spell-mob-hit";

type TVector3 = [number, number, number];

/** How close the aim must pass a mob for the strike to land on it. */
export const AREA_STRIKE_AIM_RADIUS = 0.4 as const satisfies number;

/** Where an aim cast out from `origin` lands within `range`. */
export function findAimedStrikePoint(
  state: ILorahworldServerGameState,
  world: IWorldCollision,
  origin: TVector3,
  direction: TVector3,
  range: number,
): TVector3 {
  const end: TVector3 = [
    origin[0] + direction[0] * range,
    origin[1] + direction[1] * range,
    origin[2] + direction[2] * range,
  ];
  const solid = segmentSolidEntry(world, origin, end);
  let reach: number = solid ? solid.clear : 1;
  for (const mob of Object.values(state.mobs)) {
    const definition = getMobTypeDefinition(mob.mob_type_id);
    const center: TVector3 = [
      mob.position[0],
      mob.position[1] + definition.hitbox_center_height,
      mob.position[2],
    ];
    const { distance, t } = distancePointToSegment(center, origin, end);
    if (distance <= definition.hit_radius + AREA_STRIKE_AIM_RADIUS && t < reach) {
      reach = t;
    }
  }
  const point: TVector3 = [
    origin[0] + (end[0] - origin[0]) * reach,
    origin[1] + (end[1] - origin[1]) * reach,
    origin[2] + (end[2] - origin[2]) * reach,
  ];
  // Down onto the floor beneath, so a strike in the air still lands
  return [point[0], floorHeightBelow(world, point[0], point[2], point[1]), point[2]];
}

/** The mobs a strike at `point` reaches: their hitbox within the radius. */
export function listMobsInStrike(
  state: ILorahworldServerGameState,
  point: TVector3,
  radius: number,
): string[] {
  return Object.values(state.mobs)
    .filter((mob): boolean => {
      const definition = getMobTypeDefinition(mob.mob_type_id);
      const horizontal: number = Math.hypot(mob.position[0] - point[0], mob.position[2] - point[2]);
      const vertical: number = Math.abs(
        mob.position[1] + definition.hitbox_center_height - point[1],
      );
      return (
        horizontal <= radius + definition.hit_radius &&
        vertical <= radius + definition.hitbox_center_height
      );
    })
    .map((mob) => mob.mob_id);
}

/**
 * Where a spell aimed by `caster_uid` lands within `range`: cast out from
 * their chest along the aim, or — for one at the caster, or a caster with
 * no aim origin — at their feet. Null for a caster with no position.
 */
export function findSpellTargetPoint(
  opts: ICombatSimulationOpts,
  caster_uid: string,
  aim: { yaw: number; pitch: number },
  target: "aim" | "caster",
  range: number,
): TVector3 | null {
  const { state, config } = opts;
  const feet = state.player_positions[caster_uid]?.position;
  if (!feet) {
    return null;
  }
  if (target === "aim") {
    const direction = aimDirection(sanitizeAimYaw(aim.yaw), clampAimPitch(aim.pitch));
    const origin = getPlayerProjectileOrigin(state, caster_uid, direction);
    if (origin) {
      const world = worldCollisionForGameState(state, config.chunk_size);
      return findAimedStrikePoint(state, world, origin, direction, range);
    }
  }
  return [feet[0], feet[1], feet[2]];
}

/**
 * Strike every mob round the spell's point: its damage (scaled by the
 * caster's stat and skills) and its debuffs on whatever survives, each hit
 * training the school, then throw the survivors back or drag them in.
 * Logs a `spellEffect` at the point.
 */
export function resolveAreaStrike(
  opts: ICombatSimulationOpts,
  caster: ISpellCaster,
  aim: { yaw: number; pitch: number },
  spell: SpellDefinition,
  strike: SpellAreaStrikeConfig,
): void {
  const { state, config } = opts;
  const point = findSpellTargetPoint(opts, caster.uid, aim, strike.target, strike.range);
  if (!point) {
    return;
  }
  const damage: number =
    scaleSpellDamage(strike.damage, caster.stats, spell.governing_stat) *
    caster.modifiers.damage_multiplier;
  const source: TCombatEntityRef = { kind: "player", uid: caster.uid };
  const struck: string[] = listMobsInStrike(state, point, strike.radius);
  for (const mob_id of struck) {
    const hit = strikeMobWithSpell(opts, mob_id, {
      caster_uid: caster.uid,
      skill_tree_id: spell.skill_tree_id,
      damage,
      ...(strike.effects ? { effects: strike.effects } : {}),
      duration_multiplier: caster.modifiers.duration_multiplier,
    });
    const survivor = hit?.survived ? state.mobs[mob_id] : undefined;
    if (!survivor) {
      continue;
    }
    if (strike.knockback) {
      knockMobBack(worldCollisionForGameState(state, config.chunk_size), survivor, point, strike.knockback);
    } else if (strike.pull) {
      pullMobTowards(worldCollisionForGameState(state, config.chunk_size), survivor, point, strike.pull);
    }
  }
  opts.log({
    kind: "spellEffect",
    spell_id: spell.spell_id,
    caster: source,
    position: point,
    radius: strike.radius,
    targets: struck.map((mob_id): TCombatEntityRef => ({ kind: "mob", mob_id })),
  });
}
