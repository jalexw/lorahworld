// leaf-emitters.ts
//
// Where leaves fall from: the underside of each autumn or cherry canopy —
// the lowest shedding leaf block of every column, found once per chunk
// record — and, of those, the columns near the viewer with the ground
// below them known (where their leaves come to rest). Pure: the ground
// comes in as a function.

import type { WorldBlockDefinition } from "@lorahworld/common/Blocks";
import { FALLING_FOLIAGE_BLOCKS, type TFallingFoliageKind } from "./falling-foliage-looks";

/** Leaves fall from canopies within this distance of the viewer (world units)... */
export const LEAF_VIEW_DISTANCE = 28 as const satisfies number;
/** ...at most this many columns of them, the nearest. */
export const MAX_LEAF_EMITTERS = 96 as const satisfies number;

/** One canopy column that sheds: its lowest shedding leaf block's cell. */
export interface ILeafEmitter {
  readonly x: number;
  readonly y: number;
  readonly z: number;
  readonly kind: TFallingFoliageKind;
}

/** An emitter picked for the viewer, with the height its leaves come to rest at. */
export interface ISelectedLeafEmitter extends ILeafEmitter {
  readonly ground: number;
}

/** The lowest shedding leaf of each column among some blocks. */
export function canopyUndersidesOf(blocks: Iterable<WorldBlockDefinition>): ILeafEmitter[] {
  const lowest = new Map<string, ILeafEmitter>();
  for (const block of blocks) {
    const kind: TFallingFoliageKind | undefined = FALLING_FOLIAGE_BLOCKS[block.block_type];
    if (!kind) {
      continue;
    }
    const [x, y, z] = block.position;
    const column: string = `${x},${z}`;
    const found: ILeafEmitter | undefined = lowest.get(column);
    if (!found || y < found.y) {
      lowest.set(column, { x, y, z, kind });
    }
  }
  return [...lowest.values()];
}

export interface ILeafEmitterSelectionOptions {
  view_distance?: number;
  limit?: number;
}

/**
 * The columns that shed for the viewer: the `limit` nearest within the view
 * distance (on the ground plane) whose ground `groundAt` knows and lies
 * below the canopy.
 */
export function selectLeafEmitters(
  emitters: readonly ILeafEmitter[],
  viewer_x: number,
  viewer_z: number,
  groundAt: (emitter: ILeafEmitter) => number | null,
  { view_distance = LEAF_VIEW_DISTANCE, limit = MAX_LEAF_EMITTERS }: ILeafEmitterSelectionOptions = {},
): ISelectedLeafEmitter[] {
  const candidates: { emitter: ILeafEmitter; distance: number }[] = [];
  for (const emitter of emitters) {
    const distance: number = Math.hypot(emitter.x + 0.5 - viewer_x, emitter.z + 0.5 - viewer_z);
    if (distance <= view_distance) {
      candidates.push({ emitter, distance });
    }
  }
  candidates.sort((a, b) => a.distance - b.distance);
  const selected: ISelectedLeafEmitter[] = [];
  for (const { emitter } of candidates) {
    if (selected.length >= limit) {
      break;
    }
    const ground: number | null = groundAt(emitter);
    if (ground !== null && ground < emitter.y) {
      selected.push({ ...emitter, ground });
    }
  }
  return selected;
}
