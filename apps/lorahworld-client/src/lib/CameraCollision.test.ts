import { describe, expect, test } from "bun:test";
import Position from "./Position";
import {
  castCameraRay,
  traceSolidBlocks,
  traceTerrain,
  type ICameraCollisionWorld,
} from "./CameraRaycast";
import {
  CAMERA_BOOM_EASE_OUT_SECONDS,
  easeCameraBoomFraction,
  measureCameraBoomClearance,
  placeAlongCameraBoom,
} from "./CameraCollision";

const cellKey = (x: number, y: number, z: number): string => `${x},${y},${z}`;

/** A world of the given solid cells over flat ground at y = 0. */
function worldOf(
  cells: readonly [number, number, number][],
  ground: number | null = 0,
): ICameraCollisionWorld {
  const solid = new Set(cells.map(([x, y, z]) => cellKey(x, y, z)));
  return {
    isSolidBlockAt: (x, y, z) => solid.has(cellKey(x, y, z)),
    ...(ground === null ? {} : { sampleTerrainHeight: () => ground }),
  };
}

describe("tracing a ray through the block grid", () => {
  test("stops at the face of the first solid cell, whichever way it runs", () => {
    const isSolid = worldOf([
      [3, 1, 0],
      [-3, 1, 0],
      [0, 4, 0],
    ]).isSolidBlockAt;
    expect(traceSolidBlocks([0.5, 1.5, 0.5], [1, 0, 0], 10, isSolid)).toBeCloseTo(2.5);
    expect(traceSolidBlocks([0.5, 1.5, 0.5], [-1, 0, 0], 10, isSolid)).toBeCloseTo(2.5);
    expect(traceSolidBlocks([0.5, 1.5, 0.5], [0, 1, 0], 10, isSolid)).toBeCloseTo(2.5);
    // Out of reach, or nothing that way
    expect(traceSolidBlocks([0.5, 1.5, 0.5], [1, 0, 0], 2, isSolid)).toBeNull();
    expect(traceSolidBlocks([0.5, 1.5, 0.5], [0, 0, 1], 10, isSolid)).toBeNull();
  });

  test("visits every cell a diagonal crosses, so it never slips between two", () => {
    // Two blocks touching only at an edge: a diagonal through the edge
    // must not squeeze between them
    const isSolid = worldOf([
      [1, 0, 0],
      [0, 0, 1],
    ]).isSolidBlockAt;
    const d = Math.SQRT1_2;
    const hit = traceSolidBlocks([0.5, 0.5, 0.5], [d, 0, d], 5, isSolid);
    expect(hit).not.toBeNull();
    expect(hit!).toBeCloseTo(0.5 / d);
  });

  test("never counts the cell it starts in", () => {
    const isSolid = worldOf([
      [0, 0, 0],
      [2, 0, 0],
    ]).isSolidBlockAt;
    expect(traceSolidBlocks([0.5, 0.5, 0.5], [1, 0, 0], 5, isSolid)).toBeCloseTo(1.5);
  });
});

describe("tracing a ray against the terrain", () => {
  test("finds where a descending ray meets the ground", () => {
    const flat = () => 0;
    const d = Math.SQRT1_2;
    const hit = traceTerrain([0, 2, 0], [d, -d, 0], 10, flat);
    expect(hit).not.toBeNull();
    expect(hit!).toBeCloseTo(2 / d, 1);
    expect(traceTerrain([0, 2, 0], [1, 0, 0], 10, flat)).toBeNull();
  });

  test("runs into a cliff face", () => {
    // Rock four high from x = 3 on
    const cliff = (x: number) => (x >= 3 ? 4 : 0);
    const hit = traceTerrain([0.5, 1.5, 0], [1, 0, 0], 10, cliff);
    expect(hit!).toBeCloseTo(2.5, 1);
    // ... but sails over it from above
    expect(traceTerrain([0.5, 5, 0], [1, 0, 0], 10, cliff)).toBeNull();
  });

  test("a ray starting underground only counts a fresh dip", () => {
    const ridge = (x: number) => (x < 1 ? 3 : x < 4 ? 0 : 3);
    expect(traceTerrain([0, 1, 0], [1, 0, 0], 10, ridge)!).toBeCloseTo(4, 1);
  });

  test("the nearer of a block and the ground wins", () => {
    const world = worldOf([[5, 1, 0]], 0);
    expect(castCameraRay([0.5, 1.5, 0.5], [1, 0, 0], 10, world)).toBeCloseTo(4.5);
    const d = Math.SQRT1_2;
    expect(castCameraRay([0.5, 1.5, 0.5], [d, -d, 0], 10, world)!).toBeCloseTo(1.5 / d, 1);
  });
});

describe("the camera boom", () => {
  const anchor = new Position(0.5, 1.5, 0.5);
  const desired = new Position(-8.5, 1.5, 0.5);

  test("is fully clear with nothing in the way", () => {
    expect(
      measureCameraBoomClearance({ anchor, desired, world: worldOf([]), margin: 0.3 }),
    ).toBe(1);
  });

  test("is pulled in to just in front of a wall behind the character", () => {
    // The wall's near face at x = -3, 3.5 behind the anchor
    const world = worldOf([[-4, 1, 0]]);
    const fraction = measureCameraBoomClearance({ anchor, desired, world, margin: 0.3 });
    expect(fraction).toBeCloseTo((3.5 - 0.3) / 9);
    const camera = placeAlongCameraBoom(anchor, desired, fraction);
    expect(camera.x).toBeCloseTo(-3 + 0.3);
  });

  test("a bundle of rays catches the edge a single ray grazes past", () => {
    // A block whose corner sits just beside the boom's centre line
    const world = worldOf([[-4, 1, 1]]);
    const grazing = new Position(0.5, 1.5, 0.9);
    const far = new Position(-8.5, 1.5, 0.9);
    expect(
      measureCameraBoomClearance({ anchor: grazing, desired: far, world, margin: 0.3 }),
    ).toBe(1);
    expect(
      measureCameraBoomClearance({
        anchor: grazing,
        desired: far,
        world,
        margin: 0.3,
        probe_radius: 0.2,
      }),
    ).toBeLessThan(1);
  });

  test("snaps in at once and eases back out, never past the clearance", () => {
    expect(easeCameraBoomFraction(null, 0.4, 1 / 60)).toBe(0.4);
    expect(easeCameraBoomFraction(1, 0.2, 1 / 60)).toBe(0.2);
    const easing = easeCameraBoomFraction(0.2, 1, 1 / 60);
    expect(easing).toBeGreaterThan(0.2);
    expect(easing).toBeLessThan(1);
    expect(easeCameraBoomFraction(0.2, 0.5, 10)).toBeLessThanOrEqual(0.5);
    // All but out after three ease times
    let fraction = 0.2;
    for (let frame = 0; frame < Math.round(CAMERA_BOOM_EASE_OUT_SECONDS * 3 * 60); frame++) {
      fraction = easeCameraBoomFraction(fraction, 1, 1 / 60);
    }
    expect(fraction).toBeGreaterThan(0.95);
  });
});
