// block-facing.ts
//
// Which way an orientable block (a stair, a chest) faces. Most blocks look
// the same from every side; the few that do not carry a `facing` on their
// definition in the world — the side their front is on: a chest's lid and
// latch, a stair's low step. Like the terrain's directions, north is -z,
// south +z, east +x and west -x. A block is placed facing whoever placed
// it, so stairs climb away from the builder and a chest opens towards them.

import type { z as zod } from "zod";

export const BLOCK_FACINGS = [
  "north",
  "east",
  "south",
  "west",
] as const satisfies readonly string[];

export type BlockFacing = (typeof BLOCK_FACINGS)[number];

/** What an orientable block faces when nothing says otherwise. */
export const DEFAULT_BLOCK_FACING: BlockFacing = "south";

export function isBlockFacing(value: unknown): value is BlockFacing {
  return (
    typeof value === "string" &&
    (BLOCK_FACINGS as readonly string[]).includes(value)
  );
}

export function createBlockFacingSchema(z: typeof zod) {
  return z.enum(BLOCK_FACINGS);
}

/** The unit step along the ground (dx, dz) a facing points in. */
export function blockFacingStep(facing: BlockFacing): readonly [dx: number, dz: number] {
  switch (facing) {
    case "north":
      return [0, -1];
    case "east":
      return [1, 0];
    case "south":
      return [0, 1];
    case "west":
      return [-1, 0];
  }
}

/**
 * The facing turned a number of quarter turns clockwise seen from above
 * (north → east → south → west): how a structure rotated on its site turns
 * the stairs and chests it is built with.
 */
export function rotateBlockFacing(facing: BlockFacing, quarter_turns: number): BlockFacing {
  const index: number = BLOCK_FACINGS.indexOf(facing);
  const turns: number = ((Math.round(quarter_turns) % 4) + 4) % 4;
  return BLOCK_FACINGS[(index + turns) % 4]!;
}

/**
 * The facing that turns a block's front towards someone looking along
 * (dx, dz) — the way a block faces the player who places it. The look's
 * larger horizontal component decides; a look straight down faces south.
 */
export function blockFacingTowardsViewer(look_dx: number, look_dz: number): BlockFacing {
  if (Math.abs(look_dx) > Math.abs(look_dz)) {
    return look_dx > 0 ? "west" : "east";
  }
  if (look_dz === 0) {
    return DEFAULT_BLOCK_FACING;
  }
  return look_dz > 0 ? "north" : "south";
}

/**
 * Yaw (radians about +y, counter-clockwise seen from above, 0 = south) that
 * turns a model authored facing south (+z) to the facing.
 */
export function blockFacingYaw(facing: BlockFacing): number {
  switch (facing) {
    case "south":
      return 0;
    case "east":
      return Math.PI / 2;
    case "north":
      return Math.PI;
    case "west":
      return -Math.PI / 2;
  }
}
