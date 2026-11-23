// spell-particle-context.ts
//
// Where a spell visual sheds its particles, worked out from the visual
// itself: its point and reach; for a breath or a wave, the cone opening
// from the caster's chest along the logged axis and as wide as the spell's
// half angle; for a fissure, that axis laid flat along the ground from the
// caster's feet; for a chain or a blink, the way it went. Pure.

import { getSpellDefinition } from "@lorahworld/common/Combat";
import type { SpellVisualEffect } from "@/stores/useSpellEffectsStore";
import type { IParticleEmitContext, IParticlePalette } from "./particle-bursts";

type TVector3 = readonly [number, number, number];

/** Below this reach a spell's particles still spread this far. */
export const MIN_SPELL_PARTICLE_RADIUS = 1.2;

/** The unit vector from `a` to `b` (straight up when they meet). */
export function unitBetween(a: TVector3, b: TVector3): TVector3 {
  const dx: number = b[0] - a[0];
  const dy: number = b[1] - a[1];
  const dz: number = b[2] - a[2];
  const length: number = Math.hypot(dx, dy, dz);
  return length > 1e-6 ? [dx / length, dy / length, dz / length] : [0, 1, 0];
}

/** A cone's axis laid flat on the ground: from `feet`, `length` along its heading. */
export function groundLine(feet: TVector3, axis: readonly TVector3[], length: number): TVector3[] {
  const from: TVector3 = axis[0] ?? feet;
  const to: TVector3 = axis[axis.length - 1] ?? feet;
  const dx: number = to[0] - from[0];
  const dz: number = to[2] - from[2];
  const flat: number = Math.hypot(dx, dz);
  if (flat < 1e-6) {
    return [[...feet], [...feet]];
  }
  return [
    [feet[0], feet[1], feet[2]],
    [feet[0] + (dx / flat) * length, feet[1], feet[2] + (dz / flat) * length],
  ];
}

/** How a spell visual sheds its particles: where, how far, along what, in which colours. */
export function spellParticleContext(
  effect: Pick<SpellVisualEffect, "spell_id" | "kind" | "position" | "radius" | "path">,
  palette: IParticlePalette,
  random: () => number,
): IParticleEmitContext {
  const radius: number = Math.max(MIN_SPELL_PARTICLE_RADIUS, effect.radius);
  const path: readonly TVector3[] | undefined = effect.path;
  if (effect.kind === "cone_blast" && path && path.length >= 2) {
    const spell = getSpellDefinition(effect.spell_id);
    return {
      origin: path[0]!,
      radius: effect.radius,
      direction: unitBetween(path[0]!, path[path.length - 1]!),
      half_angle: spell.effect.kind === "cone_strike" ? spell.effect.half_angle_radians : 0.4,
      palette,
      scale: 1,
      random,
    };
  }
  if (effect.kind === "ground_crack" && path && path.length >= 2) {
    const line: TVector3[] = groundLine(effect.position, path, effect.radius);
    return {
      origin: effect.position,
      radius,
      path: line,
      direction: unitBetween(line[0]!, line[1]!),
      palette,
      scale: 1,
      random,
    };
  }
  return {
    origin: effect.position,
    radius,
    ...(path && path.length > 0
      ? { path, direction: unitBetween(path[0]!, path[path.length - 1]!) }
      : {}),
    palette,
    scale: 1,
    random,
  };
}
