// spell-cone-strike.ts
//
// A breath or a wave (Dragon's Breath, Tidal Wave, Fissure): every mob in
// a cone opening out from the caster's chest along their aim — within the
// spell's range, no further off the aim than its half angle (the mob's own
// size forgiving the edge), and in plain sight of the caster, so a wall
// shelters what stands behind it — takes the spell's damage and debuffs,
// and, with a knockback, is thrown back away from the caster. Mobs only.
// Logs the caster's feet as the effect's position and the cone's axis (from
// their chest out to its range) as its path, for clients to draw it.

import { getMobTypeDefinition } from "@/Combat/MobType";
import type { ServerMobState } from "@/Combat/ServerMobState";
import type { SpellConeStrikeConfig, SpellDefinition } from "@/Combat/Spell";
import type { TCombatEntityRef } from "@/Combat/CombatEntityRef";
import { aimDirection } from "@/Combat/combat-math";
import type { IWorldCollision } from "@/physics/collision/WorldCollision";
import { scaleSpellDamage } from "@/PlayerStats/stat-modifiers";
import type { ILorahworldServerGameState } from "../game-state-schema";
import { worldCollisionForGameState } from "../ground-sampler";
import type { ICombatSimulationOpts } from "./combat-simulation-opts";
import { hasLineOfSight } from "./mob-sight";
import { knockMobBack } from "./mob-knockback";
import { clampAimPitch, getPlayerProjectileOrigin, sanitizeAimYaw } from "./player-projectile-origin";
import type { ISpellCaster } from "./spell-effects";
import { strikeMobWithSpell } from "./spell-mob-hit";

type TVector3 = [number, number, number];

/** The shape of a cone: where it opens from, its unit axis, how far and how wide. */
export interface IStrikeCone {
  origin: TVector3;
  direction: TVector3;
  range: number;
  half_angle_radians: number;
}

/**
 * The mobs inside `cone` that the caster can see, nearest first: each
 * one's hitbox centre within the range (plus its radius), and off the
 * axis by no more than the half angle plus the angle its radius subtends.
 */
export function listMobsInCone(
  state: ILorahworldServerGameState,
  world: IWorldCollision,
  cone: IStrikeCone,
): ServerMobState[] {
  const { origin, direction, range, half_angle_radians } = cone;
  const inside: { mob: ServerMobState; distance: number }[] = [];
  for (const mob of Object.values(state.mobs)) {
    const definition = getMobTypeDefinition(mob.mob_type_id);
    const centre: TVector3 = [
      mob.position[0],
      mob.position[1] + definition.hitbox_center_height,
      mob.position[2],
    ];
    const dx: number = centre[0] - origin[0];
    const dy: number = centre[1] - origin[1];
    const dz: number = centre[2] - origin[2];
    const distance: number = Math.hypot(dx, dy, dz);
    if (distance > range + definition.hit_radius) {
      continue;
    }
    if (distance > definition.hit_radius) {
      const cosine: number = (dx * direction[0] + dy * direction[1] + dz * direction[2]) / distance;
      const off_axis: number = Math.acos(Math.max(-1, Math.min(1, cosine)));
      const slack: number = Math.asin(Math.min(1, definition.hit_radius / distance));
      if (off_axis > half_angle_radians + slack) {
        continue;
      }
    }
    if (!hasLineOfSight(world, origin, centre)) {
      continue;
    }
    inside.push({ mob, distance });
  }
  return inside.sort((a, b) => a.distance - b.distance).map(({ mob }) => mob);
}

/** The cone a caster looses along their aim: from their chest, out to the spell's range. */
export function getCasterStrikeCone(
  state: ILorahworldServerGameState,
  uid: string,
  aim: { yaw: number; pitch: number },
  cone: Pick<SpellConeStrikeConfig, "range" | "half_angle_radians">,
): IStrikeCone | null {
  const direction: TVector3 = aimDirection(sanitizeAimYaw(aim.yaw), clampAimPitch(aim.pitch));
  // The chest itself: a mob hugging the caster is in front of it too
  const origin = getPlayerProjectileOrigin(state, uid, [0, 0, 0]);
  if (!origin) {
    return null;
  }
  return { origin, direction, range: cone.range, half_angle_radians: cone.half_angle_radians };
}

/** Loose the breath: strike every mob in the cone, throw the survivors back, log its axis. */
export function resolveConeStrike(
  opts: ICombatSimulationOpts,
  caster: ISpellCaster,
  aim: { yaw: number; pitch: number },
  spell: SpellDefinition,
  strike: SpellConeStrikeConfig,
): void {
  const { state, config } = opts;
  const cone = getCasterStrikeCone(state, caster.uid, aim, strike);
  const feet = state.player_positions[caster.uid]?.position;
  if (!cone || !feet) {
    return;
  }
  const world: IWorldCollision = worldCollisionForGameState(state, config.chunk_size);
  const damage: number =
    scaleSpellDamage(strike.damage, caster.stats, spell.governing_stat) *
    caster.modifiers.damage_multiplier;
  const struck: ServerMobState[] = listMobsInCone(state, world, cone);
  for (const mob of struck) {
    const hit = strikeMobWithSpell(opts, mob.mob_id, {
      caster_uid: caster.uid,
      skill_tree_id: spell.skill_tree_id,
      damage,
      ...(strike.effects ? { effects: strike.effects } : {}),
      duration_multiplier: caster.modifiers.duration_multiplier,
    });
    const survivor = hit?.survived ? state.mobs[mob.mob_id] : undefined;
    if (survivor && strike.knockback) {
      knockMobBack(world, survivor, feet, strike.knockback);
    }
  }
  const { origin, direction, range } = cone;
  const source: TCombatEntityRef = { kind: "player", uid: caster.uid };
  opts.log({
    kind: "spellEffect",
    spell_id: spell.spell_id,
    caster: source,
    position: [feet[0], feet[1], feet[2]],
    radius: range,
    targets: struck.map((mob): TCombatEntityRef => ({ kind: "mob", mob_id: mob.mob_id })),
    path: [
      [...origin],
      [origin[0] + direction[0] * range, origin[1] + direction[1] * range, origin[2] + direction[2] * range],
    ],
  });
}

export default resolveConeStrike;
