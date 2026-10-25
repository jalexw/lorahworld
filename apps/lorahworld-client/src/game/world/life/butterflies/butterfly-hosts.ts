// butterfly-hosts.ts
//
// Which flowers have a butterfly. About one flower in five is a host —
// hashed from its cell, so the same flowers always have one — and the
// effect draws the hosts nearest the viewer. Each host's butterfly takes
// its colour from its cell too, and perches on the flower's head (the
// flower itself is drawn lifted onto smooth ground, see the blocks'
// `block-ground-lift.ts`, so the perch is too). Pure: the ground lift
// comes in as a function.

import {
  blockCellCenter,
  isFlowerBlockType,
  type BlockCellPosition,
  type WorldBlockDefinition,
} from "@lorahworld/common/Blocks";
import type { TBlockChunk } from "@/stores/block-chunks";
import { atmosphereHash, atmosphereHash01 } from "@/game/world/atmosphere/atmosphere-hash";
import { linearPalette, pickColor, type TLinearRgb } from "../shared/life-colors";

/** The share of flowers with a butterfly. */
export const BUTTERFLY_HOST_CHANCE = 0.2 as const satisfies number;
/** Butterflies are drawn round flowers within this distance of the viewer (world units)... */
export const BUTTERFLY_VIEW_DISTANCE = 26 as const satisfies number;
/** ...and at most this many at once, the nearest. */
export const MAX_BUTTERFLIES = 12 as const satisfies number;
/** How high over its cell's floor a flower's head is, where a butterfly perches. */
export const BUTTERFLY_PERCH_HEIGHT = 0.55 as const satisfies number;

/** Wing colours: a monarch's orange, brimstone yellow, cabbage white, blues, a red admiral, a lilac. */
export const BUTTERFLY_COLORS: readonly TLinearRgb[] = linearPalette([
  "#f08a24",
  "#f4d64a",
  "#f4f1e4",
  "#5a96f0",
  "#7fc8f4",
  "#e05048",
  "#b07ce8",
]);

const HOST_SALT = 0x62757466;
const COLOR_SALT = 0x636f6c72;

export interface IButterflyHost {
  /** The flower's cell key, stable across selections. */
  readonly key: string;
  /** Where the butterfly perches: the flower's head (world units). */
  readonly x: number;
  readonly y: number;
  readonly z: number;
  readonly seed: number;
  readonly color: TLinearRgb;
}

/** Whether the flower in this cell has a butterfly. */
export function isButterflyHostCell(position: BlockCellPosition): boolean {
  return atmosphereHash01(position[0], position[1], position[2], HOST_SALT) < BUTTERFLY_HOST_CHANCE;
}

/** The host flowers of one chunk's blocks. */
export function butterflyHostsOf(chunk: TBlockChunk): WorldBlockDefinition[] {
  const hosts: WorldBlockDefinition[] = [];
  for (const block of chunk.values()) {
    if (isFlowerBlockType(block.block_type) && isButterflyHostCell(block.position)) {
      hosts.push(block);
    }
  }
  return hosts;
}

export interface IButterflySelectionOptions {
  view_distance?: number;
  limit?: number;
}

/**
 * The hosts that get a butterfly: the `limit` nearest `viewer` within the
 * view distance, nearest first. `liftOf` is how far the flower is drawn
 * above its cell's floor.
 */
export function selectButterflyHosts(
  flowers: readonly WorldBlockDefinition[],
  viewer: readonly [number, number, number],
  liftOf: (position: BlockCellPosition) => number,
  { view_distance = BUTTERFLY_VIEW_DISTANCE, limit = MAX_BUTTERFLIES }: IButterflySelectionOptions = {},
): IButterflyHost[] {
  const candidates: { flower: WorldBlockDefinition; distance: number }[] = [];
  for (const flower of flowers) {
    const [x, y, z] = flower.position;
    const distance: number = Math.hypot(
      blockCellCenter(x) - viewer[0],
      y + BUTTERFLY_PERCH_HEIGHT - viewer[1],
      blockCellCenter(z) - viewer[2],
    );
    if (distance <= view_distance) {
      candidates.push({ flower, distance });
    }
  }
  candidates.sort((a, b) => a.distance - b.distance);
  return candidates.slice(0, Math.max(0, limit)).map(({ flower }): IButterflyHost => {
    const [x, y, z] = flower.position;
    return {
      key: flower.position.join(","),
      x: blockCellCenter(x),
      y: y + liftOf(flower.position) + BUTTERFLY_PERCH_HEIGHT,
      z: blockCellCenter(z),
      seed: atmosphereHash(x, y, z, HOST_SALT),
      color: pickColor(BUTTERFLY_COLORS, atmosphereHash01(x, y, z, COLOR_SALT)),
    };
  });
}
