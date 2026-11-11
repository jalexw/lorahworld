// combat-threat.ts
//
// How much danger the player is in, for the music, in [0, 1]: a fight is
// full danger — the player hurt by another, or blows traded with a monster
// nearby (by them or by a friend beside them) within the last few seconds
// (`fight-memory.ts`) —, a
// monster charging at them (inside its reach and closing) nearly so, and a
// monster merely prowling near a stirring. Animals do not count, hunted or
// not (nor the tutorial's training dummies, which are not hostile). Pure:
// the mob scan takes the mobs as the store holds them.

import { getMobTypeDefinition, type MobTypeId } from "@lorahworld/common/Combat";

/** How long after the last blow the music still counts it a fight. */
export const FIGHT_MEMORY_MS = 7000 as const satisfies number;
/** A fight this far from the player (between others and a monster) still stirs their music. */
export const FIGHT_EARSHOT = 20 as const satisfies number;
/** A monster prowling within this many units is a stirring. */
export const PROWLER_RADIUS = 14 as const satisfies number;
/** A charge is a monster within its aggro reach (plus this much) closing at this speed or more. */
export const CHARGE_REACH_MARGIN = 4 as const satisfies number;
export const CHARGE_MIN_CLOSING_SPEED = 0.5 as const satisfies number;

export const THREAT_FIGHTING = 1 as const satisfies number;
export const THREAT_CHARGED = 0.85 as const satisfies number;
export const THREAT_PROWLER = 0.4 as const satisfies number;

export interface IMusicMob {
  readonly mob_type_id: MobTypeId;
  readonly position: readonly [number, number, number];
  readonly velocity: readonly [number, number, number];
}

export interface IHostileScan {
  /** The nearest hostile monster's distance, or Infinity. */
  nearest: number;
  /** Whether a hostile monster is charging at the player. */
  charging: boolean;
}

export function createHostileScan(): IHostileScan {
  return { nearest: Infinity, charging: false };
}

/** Scan the mobs round the player at (x, z) into `out`. */
export function scanHostileMobs(mobs: Iterable<IMusicMob>, x: number, z: number, out: IHostileScan): IHostileScan {
  out.nearest = Infinity;
  out.charging = false;
  for (const mob of mobs) {
    const definition = getMobTypeDefinition(mob.mob_type_id);
    if (definition.temperament !== "hostile") {
      continue;
    }
    const dx: number = x - mob.position[0];
    const dz: number = z - mob.position[2];
    const distance: number = Math.hypot(dx, dz);
    out.nearest = Math.min(out.nearest, distance);
    if (out.charging || distance > definition.aggro_radius + CHARGE_REACH_MARGIN || distance < 1e-3) {
      continue;
    }
    const closing: number = (mob.velocity[0] * dx + mob.velocity[2] * dz) / distance;
    out.charging = closing >= CHARGE_MIN_CLOSING_SPEED;
  }
  return out;
}

export interface IMusicThreatInputs {
  now_ms: number;
  /** The last fight seen (with a monster, or the player hurt by another), and how far from the player it was. */
  last_fight_at_ms: number | null;
  last_fight_distance: number;
  hostiles: IHostileScan;
}

/** The danger now, in [0, 1]. */
export function resolveMusicThreat(inputs: IMusicThreatInputs): number {
  const fighting: boolean =
    inputs.last_fight_at_ms !== null &&
    inputs.now_ms - inputs.last_fight_at_ms <= FIGHT_MEMORY_MS &&
    inputs.last_fight_distance <= FIGHT_EARSHOT;
  if (fighting) {
    return THREAT_FIGHTING;
  }
  if (inputs.hostiles.charging) {
    return THREAT_CHARGED;
  }
  if (inputs.hostiles.nearest <= PROWLER_RADIUS) {
    return THREAT_PROWLER;
  }
  return 0;
}
