// boulder-shape.ts
//
// One boulder: a lumpy dome of solid blocks resting on the ground. Each
// layer is a ragged ellipse inside the layer beneath it — narrower as it
// climbs — so every block is held up by another (the heightfield physics
// sees no overhang) and no two boulders come out alike. Its body is the
// kind's rock; the exposed cells may take the kind's accent (moss on the
// top and flanks of a woodland boulder, a cap of snow in the cold).

import {
  createWorldBlock,
  type WorldBlockDefinition,
} from "@/Blocks/Block";
import { createSeededRandom } from "../seeded-random";
import { BOULDER_KIND_DEFINITIONS, type BoulderKind } from "./boulder-kinds";

/** The furthest a boulder reaches from its centre cell, and so from any chunk edge. */
export const BOULDER_MAX_RADIUS = 2 as const satisfies number;

/** Boulders stand at least this many blocks tall... */
export const BOULDER_MIN_HEIGHT = 2 as const satisfies number;

/** How much narrower (as a fraction) the top layer is than the base. */
const TOP_LAYER_SHRINK = 0.4;
/** Cells further out than this (normalized) are a layer's rim... */
const LAYER_RIM = 0.5;
/** ...left out with this chance at the base, more often higher up. */
const BASE_RAGGED = 0.3;
const RAGGED_PER_LAYER = 0.15;

export interface IBoulderPlan {
  kind: BoulderKind;
  /** Centre cell (local-to-world already applied). */
  center_x: number;
  center_z: number;
  /** Lattice y of the bottom layer (the terrain surface level). */
  base_y: number;
  /** Half-widths of the base along x and z, in cells (1 or 2). */
  radius_x: number;
  radius_z: number;
  /** Layers tall: from BOULDER_MIN_HEIGHT to one more than the smaller radius. */
  height: number;
  /** Seeds the boulder's own random stream: its ragged rims and accents. */
  seed: number;
}

export interface IBoulderCell {
  readonly dx: number;
  readonly dy: number;
  readonly dz: number;
  /** Whether the cell takes the kind's accent block rather than its body. */
  readonly accent: boolean;
}

/** The cells of one boulder relative to its centre cell on the ground. */
export function boulderCells(plan: IBoulderPlan): IBoulderCell[] {
  const random = createSeededRandom(plan.seed);
  const { radius_x, radius_z, height } = plan;
  const layers: Set<string>[] = [];
  let below: Set<string> | null = null;
  for (let dy = 0; dy < height; dy++) {
    const scale = 1 - (TOP_LAYER_SHRINK * dy) / Math.max(1, height - 1);
    const reach_x = (radius_x + 0.5) * scale;
    const reach_z = (radius_z + 0.5) * scale;
    const ragged = BASE_RAGGED + RAGGED_PER_LAYER * dy;
    const layer = new Set<string>();
    for (let dx = -radius_x; dx <= radius_x; dx++) {
      for (let dz = -radius_z; dz <= radius_z; dz++) {
        const key = `${dx},${dz}`;
        if (below && !below.has(key)) {
          continue; // every block rests on another
        }
        const d = (dx / reach_x) ** 2 + (dz / reach_z) ** 2;
        const center = dx === 0 && dz === 0;
        if (!center && (d > 1 || (d > LAYER_RIM && random() < ragged))) {
          continue;
        }
        layer.add(key);
      }
    }
    layers.push(layer);
    below = layer;
  }
  const accent = BOULDER_KIND_DEFINITIONS[plan.kind].accent;
  const cells: IBoulderCell[] = [];
  layers.forEach((layer, dy): void => {
    for (const key of layer) {
      const [dx, dz] = key.split(",").map(Number) as [number, number];
      const top = !layers[dy + 1]?.has(key);
      const chance = accent ? (top ? accent.top_chance : accent.side_chance) : 0;
      cells.push({ dx, dy, dz, accent: chance > 0 && random() < chance });
    }
  });
  return cells;
}

/** The voxel blocks of one boulder, in the world. */
export function boulderBlocks(plan: IBoulderPlan): WorldBlockDefinition[] {
  const { body_block, accent } = BOULDER_KIND_DEFINITIONS[plan.kind];
  return boulderCells(plan).map(({ dx, dy, dz, accent: is_accent }) =>
    createWorldBlock(is_accent && accent ? accent.block : body_block, [
      plan.center_x + dx,
      plan.base_y + dy,
      plan.center_z + dz,
    ]),
  );
}
