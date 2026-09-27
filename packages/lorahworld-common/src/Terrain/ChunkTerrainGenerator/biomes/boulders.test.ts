import { describe, expect, it } from "bun:test";
import { getBlockTypeDefinition } from "@/Blocks/BlockType";
import {
  BIOME_BOULDER_ROLLS,
  BIOME_IDS,
  BOULDER_KINDS,
  BOULDER_KIND_DEFINITIONS,
  BOULDER_MAX_RADIUS,
  BOULDER_MIN_HEIGHT,
  boulderBlocks,
  boulderCells,
  boulderCountForRoll,
  listBiomesWithBoulderKind,
  type BoulderKind,
  type IBoulderPlan,
} from "./index";

function plan(overrides: Partial<IBoulderPlan> = {}): IBoulderPlan {
  return {
    kind: "stone",
    center_x: 0,
    center_z: 0,
    base_y: 0,
    radius_x: 2,
    radius_z: 2,
    height: 3,
    seed: 1,
    ...overrides,
  };
}

const SIZES: [number, number, number][] = [
  [1, 1, 2],
  [2, 1, 2],
  [1, 2, 2],
  [2, 2, 2],
  [2, 2, 3],
];

describe("boulder shapes", () => {
  it("rests every layer on the one beneath, within the boulder's radii, full height at the centre", () => {
    for (const [radius_x, radius_z, height] of SIZES) {
      for (let seed = 0; seed < 50; seed++) {
        const cells = boulderCells(plan({ radius_x, radius_z, height, seed }));
        const keys = new Set(cells.map(({ dx, dy, dz }) => `${dx},${dy},${dz}`));
        expect(keys.size).toBe(cells.length);
        for (const { dx, dy, dz } of cells) {
          expect(Math.abs(dx)).toBeLessThanOrEqual(radius_x);
          expect(Math.abs(dz)).toBeLessThanOrEqual(radius_z);
          expect(dy).toBeGreaterThanOrEqual(0);
          expect(dy).toBeLessThan(height);
          if (dy > 0) {
            expect(keys.has(`${dx},${dy - 1},${dz}`)).toBe(true);
          }
        }
        for (let dy = 0; dy < height; dy++) {
          expect(keys.has(`0,${dy},0`)).toBe(true);
        }
        // Wider at the foot than at the top
        const layer = (dy: number): number => cells.filter((c) => c.dy === dy).length;
        expect(layer(0)).toBeGreaterThanOrEqual(layer(height - 1));
      }
    }
  });

  it("comes out differently from seed to seed, and identically for one seed", () => {
    const shapes = new Set(
      Array.from({ length: 20 }, (_, seed) => JSON.stringify(boulderCells(plan({ seed })))),
    );
    expect(shapes.size).toBeGreaterThan(1);
    expect(boulderBlocks(plan({ seed: 9 }))).toEqual(boulderBlocks(plan({ seed: 9 })));
  });

  it("builds each kind from its rock, with its accent only where it grows", () => {
    for (const kind of BOULDER_KINDS) {
      const { body_block, accent } = BOULDER_KIND_DEFINITIONS[kind];
      expect(getBlockTypeDefinition(body_block).solid).toBe(true);
      const types = new Set<string>();
      for (let seed = 0; seed < 30; seed++) {
        for (const block of boulderBlocks(plan({ kind, seed, center_x: 5, base_y: 4 }))) {
          types.add(block.block_type);
          expect(getBlockTypeDefinition(block.block_type).solid).toBe(true);
          expect(block.position[1]).toBeGreaterThanOrEqual(4);
        }
      }
      expect(types.has(body_block)).toBe(true);
      if (accent) {
        expect(types.has(accent.block)).toBe(true);
        expect(types.size).toBe(2);
      } else {
        expect(types.size).toBe(1);
      }
    }
    // The woodland boulders are mossy, the dry lands' sandstone, the cold's snow-capped
    expect(BOULDER_KIND_DEFINITIONS.mossy.accent?.block).toBe("MOSSY_STONE");
    expect(BOULDER_KIND_DEFINITIONS.sandstone.body_block).toBe("SANDSTONE");
    expect(BOULDER_KIND_DEFINITIONS.snowy.accent?.block).toBe("SNOW");
    // Snow only settles on top
    for (let seed = 0; seed < 30; seed++) {
      const cells = boulderCells(plan({ kind: "snowy", seed }));
      const keys = new Set(cells.map(({ dx, dy, dz }) => `${dx},${dy},${dz}`));
      for (const cell of cells.filter((c) => c.accent)) {
        expect(keys.has(`${cell.dx},${cell.dy + 1},${cell.dz}`)).toBe(false);
      }
    }
  });
});

describe("boulder rolls", () => {
  it("gives every biome a roll (or none) and every kind a biome", () => {
    expect(BOULDER_MAX_RADIUS).toBeGreaterThanOrEqual(1);
    expect(BOULDER_MIN_HEIGHT).toBeGreaterThanOrEqual(1);
    for (const biome of BIOME_IDS) {
      const roll = BIOME_BOULDER_ROLLS[biome];
      if (!roll) continue;
      expect(roll.chance).toBeGreaterThan(0);
      expect(roll.chance).toBeLessThanOrEqual(1);
      expect(roll.count[0]).toBeGreaterThanOrEqual(1);
      expect(roll.count[1]).toBeGreaterThanOrEqual(roll.count[0]);
    }
    for (const kind of BOULDER_KINDS) {
      expect(listBiomesWithBoulderKind(kind as BoulderKind).length).toBeGreaterThan(0);
    }
  });

  it("rolls boulder counts by chance, then spreads the roll over the count range", () => {
    const roll = { kind: "stone", chance: 0.5, count: [1, 2] } as const;
    expect(boulderCountForRoll(null, 0)).toBe(0);
    expect(boulderCountForRoll(roll, 0.5)).toBe(0);
    expect(boulderCountForRoll(roll, 0)).toBe(1);
    expect(boulderCountForRoll(roll, 0.24)).toBe(1);
    expect(boulderCountForRoll(roll, 0.26)).toBe(2);
  });
});
