import { describe, expect, test } from "bun:test";
import { createWorldBlock, type BlockCellPosition } from "@/Blocks/Block";
import { BLOCK_FACINGS, blockFacingStep, type BlockFacing } from "@/Blocks/block-facing";
import { SOLID_BLOCK_SHAPES } from "@/Blocks/BlockType";
import { blockShapeCollisionBoxes } from "@/Blocks/block-collision-shapes";
import {
  createWorldCollision,
  createWorldGroundHeightSampler,
} from "@/Blocks/block-collision";
import type { TerrainDefinition } from "@/Terrain";
import {
  BLOCK_COLLISION_GRID,
  CONTACT_SKIN,
  PLAYER_COLLISION_RADIUS,
  bodyCeilingHeight,
  bodySupportHeight,
  isBodyObstructed,
  sweepBodyAlongAxis,
  type ICollisionBox,
  type IWorldCollision,
} from "./index";

const BODY: ICollisionBox = { radius: PLAYER_COLLISION_RADIUS, height: 2.9 };
const r = PLAYER_COLLISION_RADIUS;

const GROUND: TerrainDefinition = {
  type: "terrain",
  terrain_type: "GRASS",
  geometry_type: "flat",
  id: "11111111-1111-4111-8111-111111111111",
  width: 200,
  length: 200,
  origin: [-100, 0, -100],
};

/** One stone stair at `cell` facing `facing`, plus any stone blocks. */
function stairWorld(
  facing: BlockFacing,
  cell: BlockCellPosition = [0, 0, 0],
  stones: readonly BlockCellPosition[] = [],
) {
  const blocks = [
    createWorldBlock("STONE_STAIRS", cell, { facing }),
    ...stones.map((stone) => createWorldBlock("STONE", stone)),
  ];
  return {
    collision: createWorldCollision([GROUND], blocks, 10) as IWorldCollision,
    heights: createWorldGroundHeightSampler([GROUND], blocks, 10),
  };
}

describe("a stair's collision shape", () => {
  test("every solid shape's boxes sit on the half-block collision grid", () => {
    const onGrid = (value: number) =>
      Math.abs(value / BLOCK_COLLISION_GRID - Math.round(value / BLOCK_COLLISION_GRID)) < 1e-12;
    for (const shape of SOLID_BLOCK_SHAPES) {
      for (const facing of BLOCK_FACINGS) {
        for (const box of blockShapeCollisionBoxes(shape, facing) ?? []) {
          for (const value of Object.values(box)) {
            expect(onGrid(value)).toBeTrue();
            expect(value).toBeGreaterThanOrEqual(0);
            expect(value).toBeLessThanOrEqual(1);
          }
        }
      }
    }
    expect(blockShapeCollisionBoxes("cube", "south")).toBeNull();
  });

  test.each(BLOCK_FACINGS.map((facing) => [facing]))(
    "facing %s: half a block high over its tread, a whole block over its step",
    (facing) => {
      const { heights } = stairWorld(facing);
      const [dx, dz] = blockFacingStep(facing);
      // A quarter of the way in from the front, and from the back
      expect(heights(0.5 + dx * 0.25, 0.5 + dz * 0.25)).toBe(0.5);
      expect(heights(0.5 - dx * 0.25, 0.5 - dz * 0.25)).toBe(1);
      // Across the facing, the profile is the same from side to side
      expect(heights(0.5 + dx * 0.25 + dz * 0.4, 0.5 + dz * 0.25 + dx * 0.4)).toBe(0.5);
    },
  );
});

describe("a body at a stair", () => {
  // Facing west: the tread is the west half (x 0 to 0.5), the step the east
  const { collision } = stairWorld("west");

  test("steps up onto the tread from the ground, then onto the step from the tread", () => {
    // Footprint over the tread alone (the rest of it over the grass)
    expect(bodySupportHeight(collision, 0.5 - r - 0.1, 0.5, 0, r)).toBe(0.5);
    expect(isBodyObstructed(collision, 0.5 - r - 0.1, 0.5, 0, BODY)).toBeFalse();
    // From the tread, over the step too
    expect(bodySupportHeight(collision, 0.5, 0.5, 0.5, r)).toBe(1);
    expect(isBodyObstructed(collision, 0.5, 0.5, 0.5, BODY)).toBeFalse();
  });

  test("from the ground, the step is a whole block: a wall", () => {
    // Over both halves at once with the feet on the grass (coming at it
    // from the side): it stands on the tread, but the step is in the way
    expect(bodySupportHeight(collision, 0.5, 0.5, 0, r)).toBe(0.5);
    expect(isBodyObstructed(collision, 0.5, 0.5, 0, BODY)).toBeTrue();
  });

  test("a riser too high to step stops a body flush on the half-line across the cell", () => {
    // Feet still on the grass, the leading edge already over the tread:
    // the step's riser at x = 0.5 is the wall
    const sweep = sweepBodyAlongAxis(
      { collision, body: BODY, feet_y: 0, overlapped: new Set() },
      0,
      0.4 - r,
      0.5,
      2,
    );
    expect(sweep.blocked).toBeTrue();
    expect(sweep.wall_line).toBe(0.5);
    expect(sweep.position).toBeCloseTo(0.5 - r - CONTACT_SKIN, 12);
  });

  test("a head rising under a stair meets its underside, all the way across", () => {
    const { collision: overhead } = stairWorld("west", [0, 3, 0]);
    for (const x of [0.25, 0.5, 0.75]) {
      expect(bodyCeilingHeight(overhead, x, 0.5, 2.9, 3.5, r)).toBe(3);
    }
  });

  test("headroom is measured from the tread: a ceiling 2.9 tall bodies clear on the ground is too low over it", () => {
    const { collision: capped } = stairWorld("west", [0, 0, 0], [[0, 3, 0]]);
    expect(isBodyObstructed(capped, 0.5 - r - 0.1, 0.5, 0, BODY)).toBeTrue();
  });
});
