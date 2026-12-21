// TownBuildings.test.ts
//
// The town's own buildings — the townhouse, the blacksmith, the bakery, the
// town hall, the stable and the storehouse —: how much ground each claims,
// its door on the anchor's own column in its front whichever way it is
// turned (what a village sets it on its lot by), its foundation, nothing
// left floating and the roof closed over it, the walk in at its door to
// what it is for, and what makes each one what it is.

import { describe, expect, it } from "bun:test";
import { blockCellKey, type WorldBlockDefinition } from "@/Blocks/Block";
import { getBlockTypeDefinition, isOrientableBlockType, type BlockType } from "@/Blocks/BlockType";
import { blockFacingStep, rotateBlockFacing } from "@/Blocks/block-facing";
import { PREFAB_ROTATIONS, getPrefabDefinition, rotatePrefabOffset, type PrefabId, type PrefabRotation } from "@/Prefabs";
import { walkPrefab, type TCell } from "@/tests/prefab-walker";

const ANCHOR: [number, number, number] = [-30, 12, 70];
const [ax, ay, az] = ANCHOR;

interface ITownBuildingCase {
  readonly prefab_id: PrefabId;
  /** Its bounds about the anchor unturned: [min dx, max dx, min dz, max dz, top dy]. */
  readonly bounds: readonly [number, number, number, number, number];
  /** The row its door is in, and the lowest open cell of the doorway. */
  readonly door: { readonly dz: number; readonly dy: number };
  /** The columns inside its walls, [min dx, max dx, min dz, max dz], and the layer its roof starts over. */
  readonly inside: readonly [number, number, number, number];
  readonly roof_dy: number;
}

const TOWN_BUILDINGS: readonly ITownBuildingCase[] = [
  { prefab_id: "townhouse", bounds: [-2, 2, -5, 6, 11], door: { dz: 4, dy: 1 }, inside: [-1, 1, -3, 4], roof_dy: 8 },
  { prefab_id: "blacksmith", bounds: [-3, 8, -5, 4, 11], door: { dz: 3, dy: 1 }, inside: [-1, 5, -3, 2], roof_dy: 4 },
  { prefab_id: "bakery", bounds: [-5, 5, -4, 5, 10], door: { dz: 3, dy: 1 }, inside: [-3, 3, -2, 2], roof_dy: 5 },
  { prefab_id: "town_hall", bounds: [-7, 7, -5, 7, 21], door: { dz: 5, dy: 1 }, inside: [-5, 5, -3, 3], roof_dy: 9 },
  { prefab_id: "stable", bounds: [-8, 5, -4, 4, 6], door: { dz: 3, dy: 0 }, inside: [-7, 4, -2, 2], roof_dy: 3 },
  { prefab_id: "storehouse", bounds: [-4, 5, -5, 6, 12], door: { dz: 4, dy: 1 }, inside: [-2, 3, -3, 3], roof_dy: 8 },
];

function placed(prefab_id: PrefabId, rotation: PrefabRotation = 0, groundCellY?: (x: number, z: number) => number) {
  return getPrefabDefinition(prefab_id).place({ anchor: ANCHOR, rotation, seed: 7, ...(groundCellY ? { groundCellY } : {}) });
}

/** Looks up what stands at an offset from the anchor, the offset turned with the building. */
function lookup(blocks: readonly WorldBlockDefinition[], rotation: PrefabRotation = 0) {
  const byCell = new Map(blocks.map((block) => [blockCellKey(...block.position), block]));
  const at = (dx: number, dy: number, dz: number): WorldBlockDefinition | undefined => {
    const [rx, rz] = rotatePrefabOffset(dx, dz, rotation);
    return byCell.get(blockCellKey(ax + rx, ay + dy, az + rz));
  };
  return { at, typeAt: (dx: number, dy: number, dz: number): BlockType | undefined => at(dx, dy, dz)?.block_type };
}

const isSolid = (block: WorldBlockDefinition | undefined): boolean =>
  block !== undefined && getBlockTypeDefinition(block.block_type).solid;

function count(prefab_id: PrefabId, block_type: BlockType): number {
  return placed(prefab_id).blocks.filter((block) => block.block_type === block_type).length;
}

for (const { prefab_id, bounds, door, inside, roof_dy } of TOWN_BUILDINGS) {
  describe(`${prefab_id}, whichever way it is turned`, () => {
    it("claims the ground it is meant to, and nothing stands outside it", () => {
      const [min_dx, max_dx, min_dz, max_dz, top] = bounds;
      for (const rotation of PREFAB_ROTATIONS) {
        const { blocks, bounds: claimed } = placed(prefab_id, rotation);
        const corners = [rotatePrefabOffset(min_dx, min_dz, rotation), rotatePrefabOffset(max_dx, max_dz, rotation)];
        const xs = corners.map(([x]) => ax + x!).sort((a, b) => a - b);
        const zs = corners.map(([, z]) => az + z!).sort((a, b) => a - b);
        expect(claimed).toEqual({ min: [xs[0]!, ay, zs[0]!], max: [xs[1]!, ay + top, zs[1]!] });
        for (const { position } of blocks) {
          expect(position.every((at, axis) => at >= claimed.min[axis]! && at <= claimed.max[axis]!)).toBeTrue();
        }
      }
    });

    it("has its door open on the anchor's column of its front, three blocks high, and the way to it clear", () => {
      for (const rotation of PREFAB_ROTATIONS) {
        const { at } = lookup(placed(prefab_id, rotation).blocks, rotation);
        for (let dy = door.dy; dy < door.dy + 3; dy++) {
          // The doorway, and the cells before it out to the road
          for (let dz = door.dz; dz <= bounds[3] + 1; dz++) {
            expect(isSolid(at(0, dy, dz))).toBeFalse();
          }
        }
        // A wall or a beam over it: it is a doorway
        expect(isSolid(at(0, door.dy + 3, door.dz))).toBeTrue();
      }
    });

    it("is propped on cobblestone under every solid block of its ground layer, and nothing else", () => {
      for (const rotation of PREFAB_ROTATIONS) {
        const blocks = placed(prefab_id, rotation, () => ay - 3).blocks;
        const { blocks: unpropped } = placed(prefab_id, rotation);
        const footing = unpropped.filter((block) => block.position[1] === ay && isSolid(block));
        const below = blocks.filter((block) => block.position[1] < ay);
        expect(footing.length).toBeGreaterThan(0);
        expect(below.every((block) => block.block_type === "COBBLESTONE")).toBeTrue();
        expect(new Set(below.map((block) => blockCellKey(...block.position)))).toEqual(
          new Set(footing.flatMap(({ position: [x, y, z] }) => [1, 2, 3].map((down) => blockCellKey(x, y - down, z)))),
        );
      }
    });

    it("turns its stairs, windows and furniture with it", () => {
      const south = placed(prefab_id).blocks.filter((block) => isOrientableBlockType(block.block_type));
      expect(south.length).toBeGreaterThan(0);
      for (const rotation of PREFAB_ROTATIONS) {
        const { at } = lookup(placed(prefab_id, rotation).blocks, rotation);
        for (const { block_type, facing, position } of south) {
          const turned = at(position[0] - ax, position[1] - ay, position[2] - az);
          expect(turned?.block_type).toBe(block_type);
          expect(turned?.facing).toBe(rotateBlockFacing(facing!, rotation));
        }
      }
    });
  });

  describe(`${prefab_id}, as it is built`, () => {
    const { blocks } = placed(prefab_id);
    const { at, typeAt } = lookup(blocks);
    const offsetOf = ({ position: [x, y, z] }: WorldBlockDefinition) => [x - ax, y - ay, z - az] as const;

    it("leaves nothing floating: every block is joined to the ground, all that stands on a floor has one", () => {
      const reached = new Set<WorldBlockDefinition>(blocks.filter((block) => block.position[1] === ay));
      for (const block of reached) {
        const [dx, dy, dz] = offsetOf(block);
        for (const [sx, sy, sz] of [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]] as const) {
          const next = at(dx + sx, dy + sy, dz + sz);
          if (next) {
            reached.add(next);
          }
        }
      }
      expect(blocks.filter((block) => !reached.has(block))).toEqual([]);
      for (const block of blocks) {
        const [dx, dy, dz] = offsetOf(block);
        if (dy > 0 && !isSolid(block) && block.block_type !== "HERALDIC_BANNER") {
          expect(isSolid(at(dx, dy - 1, dz))).toBeTrue();
        }
      }
    });

    it("is roofed over every column inside its walls", () => {
      const [min_dx, max_dx, min_dz, max_dz] = inside;
      for (let dx = min_dx; dx <= max_dx; dx++) {
        for (let dz = min_dz; dz <= max_dz; dz++) {
          const roof = Array.from({ length: bounds[4] + 1 - roof_dy }, (_, i) => at(dx, roof_dy + i, dz));
          expect(roof.some(isSolid)).toBeTrue();
        }
      }
    });

    it("has every window looking out, every chair at a table, every banner, rack and bed against a wall", () => {
      for (const block of blocks) {
        const [dx, dy, dz] = offsetOf(block);
        const [fx, fz] = block.facing ? blockFacingStep(block.facing) : [0, 0];
        if (block.block_type === "GLASS_WINDOW") {
          expect(isSolid(at(dx + fx, dy, dz + fz))).toBeFalse();
        } else if (block.block_type === "OAK_CHAIR") {
          expect(typeAt(dx + fx, dy, dz + fz)).toBe("OAK_TABLE");
        } else if (["HERALDIC_BANNER", "WEAPON_RACK", "BED"].includes(block.block_type)) {
          expect(isSolid(at(dx - fx, dy, dz - fz))).toBeTrue();
        }
      }
    });

    it("is lit by lanterns before its door", () => {
      const before = blocks.filter((block) => block.block_type === "LANTERN" && offsetOf(block)[2] > door.dz);
      expect(before.length).toBeGreaterThanOrEqual(2);
    });
  });
}

describe("walking into the town's buildings, without a jump or a crouch", () => {
  const WALKS: readonly [name: string, prefab_id: PrefabId, path: readonly TCell[], feet_y: number][] = [
    [
      "the townhouse: up its stairs, round the railing and to the bed",
      "townhouse",
      // The flight is climbed northwards from (1, 0) to (1, -3)
      [[0, 8], [0, 4], [0, 1], [1, 1], [1, 0], [1, -1], [1, -2], [1, -3], [0, -3], [-1, -3], [-1, 3], [0, 3], [1, 3]],
      5,
    ],
    ["the smithy: up the steps to the forge's fire", "blacksmith", [[4, 7], [4, 3], [3, 0], [4, -2]], 1],
    [
      "the smithy: in at the workshop's door and through to the forge",
      "blacksmith",
      [[0, 7], [0, 3], [0, 0], [2, 0], [3, 0], [3, -2]],
      1,
    ],
    ["the bakery: in under the awning to the counter", "bakery", [[0, 8], [0, 5], [0, 3], [0, 1]], 1],
    ["the bakery: round the counter to the oven", "bakery", [[0, 8], [0, 3], [2, 1], [2, 0], [2, -1], [-2, -1]], 1],
    ["the town hall: through the portico to the hearth", "town_hall", [[0, 10], [0, 5], [0, 2], [-5, 2], [-5, 0]], 1],
    [
      "the town hall: up the wide flight and out onto the balcony",
      "town_hall",
      // The flight is climbed northwards from (4, 2) to (4, -2)
      [[0, 10], [0, 3], [4, 3], [4, 2], [4, 1], [4, 0], [4, -1], [4, -2], [2, -2], [0, -2], [0, 4], [0, 5], [0, 6]],
      6,
    ],
    ["the stable: into the tack bay, to the workbench", "stable", [[0, 7], [0, 3], [0, -1]], 0],
    ["the stable: into the middle stall, to its trough", "stable", [[-4, 7], [-4, 3], [-4, 0]], 0],
    [
      "the storehouse: in between its doors and up to the loft's loading door",
      "storehouse",
      // The flight is climbed northwards from (-2, 2) to (-2, -2)
      [[0, 9], [0, 4], [0, 3], [-2, 3], [-2, 2], [-2, 1], [-2, 0], [-2, -1], [-2, -2], [-2, -3], [-1, -2], [0, -1], [0, 3]],
      6,
    ],
  ];

  it.each(WALKS)("%s", (_name, prefab_id, path, feet_y) => {
    const walk = walkPrefab(prefab_id, path);
    expect(walk.arrived).toBeTrue();
    expect(walk.feet_y).toBe(feet_y);
    expect(walk.violations).toEqual([]);
  });
});

describe("what makes each of them", () => {
  it("the townhouse is five blocks wide and jetties its upper floor over the step", () => {
    const { min, max } = placed("townhouse").bounds;
    expect(max[0] - min[0] + 1).toBe(5);
    const { typeAt } = lookup(placed("townhouse").blocks);
    expect(typeAt(0, 0, 5)).toBe("STONE_STAIRS");
    expect(typeAt(0, 4, 5)).toBe("WOOD_LOG");
    expect([-1, 0, 1].map((dx) => typeAt(dx, 6, 5))).toEqual(["GLASS_WINDOW", "GLASS_WINDOW", "GLASS_WINDOW"]);
    expect(typeAt(1, 5, 3)).toBe("BED");
    expect(count("townhouse", "PLASTER")).toBeGreaterThan(20);
  });

  it("the smithy has its fire raised under a chimney past its ridge, arms, armour and a trough", () => {
    const { typeAt } = lookup(placed("blacksmith").blocks);
    expect(typeAt(4, 2, -3)).toBe("CAMPFIRE");
    for (let dy = 3; dy <= 11; dy++) {
      expect(typeAt(4, dy, -3)).toBe("CLAY_BRICKS");
    }
    expect(typeAt(0, 9, 0)).toBe("STONE_BRICKS");
    expect(count("blacksmith", "WEAPON_RACK")).toBe(2);
    expect(count("blacksmith", "SUIT_OF_ARMOR")).toBe(1);
    expect(count("blacksmith", "STILL_WATER")).toBe(2);
    expect(count("blacksmith", "WORKBENCH")).toBeGreaterThan(0);
    // The forge is open to the street between the workshop and its corner post
    for (const dx of [3, 4, 5]) {
      expect([1, 2, 3].map((dy) => typeAt(dx, dy, 3))).toEqual([undefined, undefined, undefined]);
    }
  });

  it("the bakery has a counter facing its door, an oven, and a striped awning over its shop windows", () => {
    const { typeAt } = lookup(placed("bakery").blocks);
    expect(typeAt(0, 1, 0)).toBe("OAK_TABLE");
    expect(typeAt(-2, 1, -2)).toBe("CAMPFIRE");
    expect(typeAt(-2, 10, -2)).toBe("CLAY_BRICKS");
    expect(count("bakery", "PANTRY_SHELF")).toBeGreaterThan(0);
    for (const dx of [-3, -2, 2, 3]) {
      expect([typeAt(dx, 2, 3), typeAt(dx, 3, 3)]).toEqual(["GLASS_WINDOW", "GLASS_WINDOW"]);
      expect(typeAt(dx, 1, 4)).toBe("FLOWER_POT");
    }
    for (let dx = -4; dx <= 4; dx++) {
      expect(typeAt(dx, 4, 5)).toBe(dx % 2 === 0 ? "CHERRY_PLANKS" : "BIRCH_PLANKS");
    }
  });

  it("the town hall is the biggest and tallest of the village's buildings, a clock on its tower", () => {
    const size = (prefab_id: PrefabId): [footprint: number, height: number] => {
      const { min, max } = placed(prefab_id).bounds;
      return [(max[0] - min[0] + 1) * (max[2] - min[2] + 1), max[1] - min[1] + 1];
    };
    const [footprint, height] = size("town_hall");
    const others: readonly PrefabId[] = [
      ...(["tavern", "chapel", "windmill", "watchtower", "barn", "brick_house"] as const),
      ...TOWN_BUILDINGS.map((building) => building.prefab_id).filter((prefab_id) => prefab_id !== "town_hall"),
    ];
    for (const other of others) {
      expect(footprint).toBeGreaterThan(size(other)[0]);
      expect(height).toBeGreaterThan(size(other)[1]);
    }
    const { typeAt } = lookup(placed("town_hall").blocks);
    for (const [dx, dz] of [[0, 5], [-2, 3], [2, 3]] as const) {
      expect(typeAt(dx, 12, dz)).toBe("CHISELED_STONE_BRICKS");
    }
    expect(typeAt(0, 15, 3)).toBe("LANTERN");
    expect(count("town_hall", "HERALDIC_BANNER")).toBe(5);
    expect(count("town_hall", "OAK_CHAIR")).toBeGreaterThanOrEqual(12);
    expect(count("town_hall", "BOOKSHELF")).toBeGreaterThanOrEqual(8);
    expect(count("town_hall", "CHEST")).toBe(1);
  });

  it("the stable has three stalls parted by fences, hay, and a trough held in by stone", () => {
    const { blocks } = placed("stable");
    const { typeAt } = lookup(blocks);
    for (const dx of [-5, -2, 2]) {
      for (let dz = -1; dz <= 2; dz++) {
        expect(typeAt(dx, 0, dz)).toBe("OAK_FENCE");
      }
    }
    expect(count("stable", "HAY_BALE")).toBeGreaterThanOrEqual(4);
    expect(count("stable", "BARREL")).toBe(2);
    const water = blocks.filter((block) => block.block_type === "STILL_WATER");
    expect(water).toHaveLength(2);
    for (const { position: [x, y, z] } of water) {
      for (const [sx, sz] of [[1, 0], [-1, 0], [0, 1], [0, -1]] as const) {
        expect(typeAt(x + sx - ax, y - ay, z + sz - az)).toBeDefined();
      }
    }
  });

  it("the storehouse has doors two blocks wide below and above, a hoist over them, and its stores", () => {
    const { typeAt } = lookup(placed("storehouse").blocks);
    for (const dx of [0, 1]) {
      for (const dy of [1, 2, 3, 6, 7, 8]) {
        expect(typeAt(dx, dy, 4)).toBeUndefined();
      }
    }
    expect([4, 5, 6].map((dz) => typeAt(0, 10, dz))).toEqual(["WOOD_LOG", "WOOD_LOG", "WOOD_LOG"]);
    expect([9, 8, 7].map((dy) => typeAt(0, dy, 6))).toEqual(["OAK_FENCE", "OAK_FENCE", "OAK_FENCE"]);
    expect(typeAt(0, 6, 6)).toBe("HAY_BALE");
    expect([1, 2, 3].map((dy) => typeAt(3, dy, -1))).toEqual(["BARREL", "BARREL", "BARREL"]);
    expect(count("storehouse", "BARREL")).toBeGreaterThanOrEqual(10);
    expect(count("storehouse", "CHEST")).toBe(3);
  });
});
