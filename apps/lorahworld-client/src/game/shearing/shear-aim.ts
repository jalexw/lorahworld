// shear-aim.ts
//
// Which woolly animal the crosshair rests on for the shears: the nearest
// unshorn mob with a fleece (a sheep — see
// @lorahworld/common/Combat/mob-fleece) whose body — an upright cylinder
// from its hooves as tall as twice its hitbox centre, its hit radius
// across — the sight line passes through, within shearing reach of the
// player's feet and in front of the first block or ground it meets. Pure,
// from the sight line and the mobs.

import {
  SHEARING_REACH,
  getMobTypeDefinition,
  isWithinShearingReach,
  type MobTypeId,
} from "@lorahworld/common/Combat";
import { rayUprightCylinderDistance } from "@/game/npcs/npc-aim";

type Vec3 = readonly [number, number, number];

/** What the aim needs to know of a mob (the mobs store's entries have it). */
export interface IShearableMobView {
  mob_id: string;
  mob_type_id: MobTypeId;
  position: Vec3;
  health: number;
  shorn?: boolean;
}

/** Whether a mob can be sheared now: woolly, alive and not shorn. */
export function isShearable(mob: IShearableMobView): boolean {
  return mob.health > 0 && mob.shorn !== true && getMobTypeDefinition(mob.mob_type_id).fleece !== undefined;
}

export interface IPickAimedShearableMobOpts<TMob extends IShearableMobView> {
  origin: Vec3;
  direction: Vec3;
  /** The player's feet (shearing reach is measured from them). */
  player: Vec3;
  mobs: Iterable<TMob>;
  /** How far along the line its first block or ground is (it stops there); null for none. */
  blocked_at: number | null;
  /** Shearing reach (a hair under the server's, so a shearing offered is one it takes). */
  reach?: number;
}

/** The woolly animal the sight line rests on, or null. */
export function pickAimedShearableMob<TMob extends IShearableMobView>(
  opts: IPickAimedShearableMobOpts<TMob>,
): TMob | null {
  const reach: number = opts.reach ?? SHEARING_REACH - 0.2;
  let best: TMob | null = null;
  let bestDistance: number = Infinity;
  for (const mob of opts.mobs) {
    if (!isShearable(mob) || !isWithinShearingReach(opts.player, mob.position, reach)) {
      continue;
    }
    const definition = getMobTypeDefinition(mob.mob_type_id);
    const distance = rayUprightCylinderDistance(
      opts.origin,
      opts.direction,
      mob.position,
      definition.hit_radius,
      definition.hitbox_center_height * 2,
    );
    if (
      distance === null ||
      distance >= bestDistance ||
      (opts.blocked_at !== null && distance > opts.blocked_at)
    ) {
      continue;
    }
    best = mob;
    bestDistance = distance;
  }
  return best;
}
