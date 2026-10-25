// bird-presence.ts
//
// What birds are about the camera this frame, for anything that wants to
// follow them without simulating them itself (birdsong that sings where
// the songbirds are, say): how many of each kind are drawn within earshot,
// and how near the nearest of each is. `Birds` rewrites it every frame;
// like the atmosphere frame it is a plain module-level object — reading it
// costs nothing and never re-renders React. Never write to it elsewhere.

import { BIRD_KIND_IDS, type BirdKindId } from "./bird-kinds";

/** How far from the camera a bird counts as within earshot. */
export const BIRD_EARSHOT = 40 as const satisfies number;

export interface IBirdPresence {
  /** Birds of each kind drawn within earshot this frame. */
  readonly near: Record<BirdKindId, number>;
  /** How far the nearest bird of each kind is (Infinity when none is drawn). */
  readonly nearest: Record<BirdKindId, number>;
}

function perKind(value: number): Record<BirdKindId, number> {
  return Object.fromEntries(BIRD_KIND_IDS.map((id) => [id, value])) as Record<BirdKindId, number>;
}

export function createBirdPresence(): IBirdPresence {
  return { near: perKind(0), nearest: perKind(Infinity) };
}

export function clearBirdPresence(presence: IBirdPresence): void {
  for (const id of BIRD_KIND_IDS) {
    presence.near[id] = 0;
    presence.nearest[id] = Infinity;
  }
}

/** Count one drawn bird `distance` from the camera. */
export function noteBirdPresence(presence: IBirdPresence, kind: BirdKindId, distance: number): void {
  if (distance <= BIRD_EARSHOT) {
    presence.near[kind]++;
  }
  if (distance < presence.nearest[kind]) {
    presence.nearest[kind] = distance;
  }
}

/** The birds about the camera this frame (written by `Birds`). */
export const birdPresence: IBirdPresence = createBirdPresence();
