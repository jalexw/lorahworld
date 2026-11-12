// block-collision-shapes.ts
//
// The space a solid block fills inside its cell, by shape. Nearly every
// solid shape fills all of it — the cube, the battlement (its merlons are
// too slight to stand between), the chest, the railing and the fence (a
// bridge's edge, a paddock's, a garden's picket fence, is its cell's, a block high), the window
// (a wall's opening, glazed, is as closed as the wall), the portcullis (a
// gate's grating bars it like the gate's wall) and the fountain (its
// rim and pedestal stand too close together to step between). A stair fills its lower half
// and, above that, only the half away from its front: a half-height tread
// before a full-height step, the same profile it is drawn with. That is
// what makes a flight of stairs walkable: each tread and each step is half
// a block, within a body's step up (`MAX_PLAYER_STEP_UP_HEIGHT`), so a
// player — or a mob — climbs it without jumping.
//
// Boxes are fractions of the cell with every face on a multiple of
// `BLOCK_COLLISION_GRID` (half a block), the lines movement sweeps against.

import type {
  ICellBox,
  ISolidBlockCell,
} from "@/physics/collision/WorldCollision";
import {
  getBlockTypeDefinition,
  isSolidBlockShape,
  type SolidBlockShape,
} from "./BlockType";
import { getWorldBlockFacing, type WorldBlockDefinition } from "./Block";
import {
  BLOCK_FACINGS,
  DEFAULT_BLOCK_FACING,
  blockFacingStep,
  type BlockFacing,
} from "./block-facing";

/** The lower half of a cell, all the way across. */
const STAIR_TREAD: ICellBox = {
  min_x: 0,
  min_y: 0,
  min_z: 0,
  max_x: 1,
  max_y: 0.5,
  max_z: 1,
};

/**
 * A stair facing `facing`: its tread, and the full-height half of the cell
 * behind it (on the side away from the front).
 */
function stairBoxes(facing: BlockFacing): readonly ICellBox[] {
  const [dx, dz] = blockFacingStep(facing);
  // The step spans the cell across the facing, and the back half along it
  const step: ICellBox = {
    min_x: dx < 0 ? 0.5 : 0,
    max_x: dx > 0 ? 0.5 : 1,
    min_y: 0,
    max_y: 1,
    min_z: dz < 0 ? 0.5 : 0,
    max_z: dz > 0 ? 0.5 : 1,
  };
  return [STAIR_TREAD, step];
}

const STAIR_BOXES_BY_FACING = Object.fromEntries(
  BLOCK_FACINGS.map((facing) => [facing, stairBoxes(facing)]),
) as Record<BlockFacing, readonly ICellBox[]>;

/**
 * The parts of its cell a solid block of `shape` facing `facing` fills, or
 * null when it fills all of it.
 */
export function blockShapeCollisionBoxes(
  shape: SolidBlockShape,
  facing: BlockFacing,
): readonly ICellBox[] | null {
  switch (shape) {
    case "stairs":
      return STAIR_BOXES_BY_FACING[facing];
    case "cube":
    case "battlement":
    case "chest":
    case "railing":
    case "fence":
    case "window":
    case "fountain":
    case "picket_fence":
    case "portcullis":
      return null;
  }
}

/**
 * A block's cell as the collision sees it, or null for a block bodies pass
 * through (leaves, plants, portals).
 */
export function solidBlockCell(block: WorldBlockDefinition): ISolidBlockCell | null {
  const definition = getBlockTypeDefinition(block.block_type);
  if (!definition.solid) {
    return null;
  }
  return {
    y: block.position[1],
    boxes: isSolidBlockShape(definition.shape)
      ? blockShapeCollisionBoxes(
          definition.shape,
          getWorldBlockFacing(block) ?? DEFAULT_BLOCK_FACING,
        )
      : null,
  };
}
