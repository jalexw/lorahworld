// registry.ts
//
// Every bird kind, keyed by BIRD_KIND_IDS, and the choice of which kind
// gathers over a piece of ground — a pure function of the ground and a
// roll, so every client picks the same kind for the same flock.

import {
  BIRD_KIND_IDS,
  type BirdActivity,
  type BirdGround,
  type BirdKindId,
  type IBirdKindDefinition,
} from "./BirdKind";
import { SONGBIRD } from "./songbird";
import { SWALLOW } from "./swallow";
import { CROW } from "./crow";
import { GULL } from "./gull";
import { BAT } from "./bat";

export const BIRD_KIND_DEFINITIONS: Readonly<Record<BirdKindId, IBirdKindDefinition>> = {
  songbird: SONGBIRD,
  swallow: SWALLOW,
  crow: CROW,
  gull: GULL,
  bat: BAT,
};

export function getBirdKindDefinition(id: BirdKindId): IBirdKindDefinition {
  return BIRD_KIND_DEFINITIONS[id];
}

export function listBirdKindDefinitions(): readonly IBirdKindDefinition[] {
  return BIRD_KIND_IDS.map((id) => BIRD_KIND_DEFINITIONS[id]);
}

export interface IBirdKindChoice {
  readonly activity: BirdActivity;
  /** Whether open water is near the spot (coastal kinds need it). */
  readonly near_water: boolean;
  /** Only the kinds that land near players (a perched group rather than a flock). */
  readonly perching?: boolean;
}

/** How strongly a kind is drawn to a ground for this choice (0: never there). */
export function birdKindWeight(
  kind: IBirdKindDefinition,
  ground: BirdGround,
  { activity, near_water, perching = false }: IBirdKindChoice,
): number {
  if (kind.activity !== activity || (perching && !kind.perches)) {
    return 0;
  }
  if (kind.coastal && !near_water && ground !== "water") {
    return 0;
  }
  return Math.max(0, kind.grounds[ground] ?? 0);
}

/**
 * The kind that gathers over a ground, picked by the kinds' weights there
 * with `roll` in [0, 1); null where none does (or off the loaded ground).
 */
export function pickBirdKind(
  ground: BirdGround | null,
  roll: number,
  choice: IBirdKindChoice,
): IBirdKindDefinition | null {
  if (ground === null) {
    return null;
  }
  let total = 0;
  for (const id of BIRD_KIND_IDS) {
    total += birdKindWeight(BIRD_KIND_DEFINITIONS[id], ground, choice);
  }
  if (total <= 0) {
    return null;
  }
  let remaining: number = Math.min(Math.max(roll, 0), 0.999999) * total;
  for (const id of BIRD_KIND_IDS) {
    const kind = BIRD_KIND_DEFINITIONS[id];
    remaining -= birdKindWeight(kind, ground, choice);
    if (remaining < 0) {
      return kind;
    }
  }
  return null;
}
