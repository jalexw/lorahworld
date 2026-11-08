// npc-aim.ts
//
// Which NPC the crosshair rests on: the nearest whose body — an upright
// cylinder from their feet to the top of their head, their hitbox's radius
// across (`getNpcBody`) — the sight line passes through, within talking
// reach of the player and in front of the first block or ground it meets.
// Pure, from the sight line and the NPCs.

import {
  NPC_TALK_REACH,
  getNpcBody,
  getNpcTypeDefinition,
  isWithinNpcTalkReach,
  type ServerNpcState,
} from "@lorahworld/common/Npcs";

type Vec3 = readonly [number, number, number];

/**
 * How far along a ray (from `origin`, `direction` of unit length) it enters
 * an upright cylinder standing at `base` — null if it never does ahead of
 * its start. A ray starting inside hits at 0.
 */
export function rayUprightCylinderDistance(
  origin: Vec3,
  direction: Vec3,
  base: Vec3,
  radius: number,
  height: number,
): number | null {
  const [ox, oy, oz] = origin;
  const [dx, dy, dz] = direction;
  const fx: number = ox - base[0];
  const fz: number = oz - base[2];
  // Across: (fx + t dx)² + (fz + t dz)² <= r²
  let enter: number = -Infinity;
  let exit: number = Infinity;
  const a: number = dx * dx + dz * dz;
  const c: number = fx * fx + fz * fz - radius * radius;
  if (a < 1e-12) {
    if (c > 0) return null;
  } else {
    const b: number = 2 * (fx * dx + fz * dz);
    const discriminant: number = b * b - 4 * a * c;
    if (discriminant < 0) return null;
    const root: number = Math.sqrt(discriminant);
    enter = (-b - root) / (2 * a);
    exit = (-b + root) / (2 * a);
  }
  // Up: base.y <= oy + t dy <= base.y + height
  const bottom: number = base[1];
  const top: number = base[1] + height;
  if (Math.abs(dy) < 1e-12) {
    if (oy < bottom || oy > top) return null;
  } else {
    const t0: number = (bottom - oy) / dy;
    const t1: number = (top - oy) / dy;
    enter = Math.max(enter, Math.min(t0, t1));
    exit = Math.min(exit, Math.max(t0, t1));
  }
  enter = Math.max(enter, 0);
  return enter <= exit ? enter : null;
}

export interface IPickAimedNpcOpts {
  /** The sight line. */
  origin: Vec3;
  direction: Vec3;
  /** The player's feet (talking reach is measured from them). */
  player: Vec3;
  npcs: Iterable<ServerNpcState>;
  /** How far along the line its first block or ground is (it stops there); null for none. */
  blocked_at: number | null;
  /** Talking reach (a hair under the server's, so a talk offered is one it takes). */
  reach?: number;
}

/** The NPC the sight line rests on, or null. */
export function pickAimedNpc(opts: IPickAimedNpcOpts): ServerNpcState | null {
  const reach: number = opts.reach ?? NPC_TALK_REACH - 0.25;
  let best: ServerNpcState | null = null;
  let bestDistance: number = Infinity;
  for (const npc of opts.npcs) {
    if (!isWithinNpcTalkReach(opts.player, npc.position, reach)) {
      continue;
    }
    const body = getNpcBody(getNpcTypeDefinition(npc.npc_type_id));
    const distance = rayUprightCylinderDistance(opts.origin, opts.direction, npc.position, body.radius, body.height);
    if (
      distance === null ||
      distance >= bestDistance ||
      (opts.blocked_at !== null && distance > opts.blocked_at)
    ) {
      continue;
    }
    best = npc;
    bestDistance = distance;
  }
  return best;
}
