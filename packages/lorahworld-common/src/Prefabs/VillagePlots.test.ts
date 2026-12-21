// VillagePlots.test.ts
//
// The open-air plots a village sprawls out with — the orchard, the
// vegetable garden, the hay yard, the lily pond, the graveyard, the village
// green, the lumber yard and the wayside shrine: each claims all it builds,
// is entered in the middle of its front and walked into without a jump
// whichever way it is turned, stands on something everywhere, and has what
// makes it what it is.

import { describe, expect, it } from "bun:test";
import { blockCellCenter, blockCellKey, type WorldBlockDefinition } from "@/Blocks/Block";
import { getBlockGrowthStageCount, getBlockTypeDefinition, isFlowerBlockType, isLeafBlockType, type BlockType } from "@/Blocks";
import { createWorldCollision } from "@/Blocks/block-collision";
import { blockFacingStep, rotateBlockFacing } from "@/Blocks/block-facing";
import {
  PREFAB_ROTATIONS,
  getPrefabDefinition,
  rotatePrefabOffset,
  type PrefabId,
  type PrefabRotation,
} from "@/Prefabs";
import { fullSprintStamina, SPRINT_STAMINA_BASE_MAX, stepPlayerMovement } from "@/physics";
import { getPlayerCollisionBody } from "@/player/character-metrics";
import { blockOverlapDepth, headingTowards, parkourInput, PARKOUR_OVERLAP_TOLERANCE } from "@/tests/parkour-runner";
import type { TerrainDefinition } from "@/Terrain";

const PLOTS = [
  "orchard",
  "vegetable_garden",
  "hay_yard",
  "lily_pond",
  "graveyard",
  "village_green",
  "lumber_yard",
  "wayside_shrine",
] as const satisfies readonly PrefabId[];

/** The plots closed all round but for their way in, the width of it and what they are closed with. */
const ENCLOSED = [
  ["orchard", 1, ["OAK_FENCE"]],
  ["vegetable_garden", 1, ["WHITE_PICKET_FENCE"]],
  ["hay_yard", 3, ["OAK_FENCE"]],
  ["graveyard", 1, ["COBBLESTONE", "MOSSY_STONE_BRICKS", "STONE_BRICKS"]],
] as const satisfies readonly (readonly [PrefabId, number, readonly BlockType[]])[];

/** How high a plot's way in is kept clear: a player's height. */
const HEADROOM = 3 as const;

type TCell = readonly [dx: number, dz: number];

/** A prefab set down with its anchor at the origin, so a block's cell is its offset. */
function placed(prefab_id: PrefabId, rotation: PrefabRotation = 0) {
  const { blocks, bounds } = getPrefabDefinition(prefab_id).place({ anchor: [0, 0, 0], rotation, seed: 5 });
  const byCell = new Map(blocks.map((block) => [blockCellKey(...block.position), block]));
  return {
    blocks,
    bounds,
    typeAt: (x: number, y: number, z: number): BlockType | undefined => byCell.get(blockCellKey(x, y, z))?.block_type,
    ofType: (...types: BlockType[]) => blocks.filter((block) => types.includes(block.block_type)),
  };
}

/** How far the plot's front edge lies before its anchor. */
function frontOf(prefab_id: PrefabId): number {
  return placed(prefab_id).bounds.max[2];
}

const GROUND: TerrainDefinition = {
  type: "terrain",
  terrain_type: "GRASS",
  geometry_type: "flat",
  id: "0d3f6a52-91c4-4b7e-8a15-6c2e9f4b7d10",
  width: 80,
  length: 80,
  origin: [-40, 0, -40],
};

/** Steer a default body along the cells, never jumping: whether it arrived, and what it passed into. */
function walk(blocks: readonly WorldBlockDefinition[], path: readonly TCell[]) {
  const world = createWorldCollision([GROUND], [...blocks], 10);
  const body = getPlayerCollisionBody(null);
  let state = {
    position: [blockCellCenter(path[0]![0]), 0, blockCellCenter(path[0]![1])] as [number, number, number],
    velocity: [0, 0, 0] as [number, number, number],
    stamina: fullSprintStamina(SPRINT_STAMINA_BASE_MAX),
  };
  const violations: string[] = [];
  let next = 1;
  for (let step = 0; step < 2000 && next < path.length; step++) {
    const [cx, cz] = path[next]!;
    const dx = blockCellCenter(cx) - state.position[0];
    const dz = blockCellCenter(cz) - state.position[2];
    if (Math.hypot(dx, dz) < 0.2) {
      next++;
      continue;
    }
    const { position, velocity, stamina } = stepPlayerMovement(
      parkourInput({ cameraYaw: headingTowards(dx, dz) }),
      state,
      { world, body, maxStamina: SPRINT_STAMINA_BASE_MAX },
    );
    state = { position, velocity, stamina };
    for (const block of blocks) {
      if (blockOverlapDepth(position, body, block) > PARKOUR_OVERLAP_TOLERANCE) {
        violations.push(`step ${step}: into ${block.block_type} at ${block.position}`);
      }
    }
  }
  return { arrived: next >= path.length, violations };
}

describe.each(PLOTS)("%s, at every rotation", (prefab_id) => {
  it("claims every block it builds, from its ground layer up", () => {
    for (const rotation of PREFAB_ROTATIONS) {
      const { blocks, bounds } = placed(prefab_id, rotation);
      expect(bounds).toEqual(getPrefabDefinition(prefab_id).bounds({ anchor: [0, 0, 0], rotation, seed: 5 }));
      expect(bounds.min[1]).toBe(0);
      for (const { position } of blocks) {
        for (const axis of [0, 1, 2] as const) {
          expect(position[axis]).toBeGreaterThanOrEqual(bounds.min[axis]);
          expect(position[axis]).toBeLessThanOrEqual(bounds.max[axis]);
        }
      }
    }
  });

  it("is entered on its anchor's own column, in the middle of its front, and walked into without a jump", () => {
    const front = frontOf(prefab_id);
    for (const rotation of PREFAB_ROTATIONS) {
      const { blocks, bounds, typeAt } = placed(prefab_id, rotation);
      const turned = (dz: number): TCell => rotatePrefabOffset(0, dz, rotation);
      // The way in is the front edge itself: one cell further on is outside
      const [ox, oz] = turned(front + 1);
      expect(ox > bounds.max[0] || ox < bounds.min[0] || oz > bounds.max[2] || oz < bounds.min[2]).toBeTrue();
      for (const dz of [front, front + 1]) {
        const [x, z] = turned(dz);
        for (let y = 0; y < HEADROOM; y++) {
          const type = typeAt(x, y, z);
          expect(type !== undefined && getBlockTypeDefinition(type).solid).toBeFalse();
        }
      }
      const { arrived, violations } = walk(blocks, [front + 3, front + 1, front, 0].map(turned));
      expect(violations).toEqual([]);
      expect(arrived).toBeTrue();
    }
  });

  it("turns every orientable block with it", () => {
    const south = placed(prefab_id).blocks;
    for (const rotation of PREFAB_ROTATIONS) {
      const turned = new Map(placed(prefab_id, rotation).blocks.map((b) => [blockCellKey(...b.position), b]));
      for (const block of south.filter((b) => b.facing !== undefined)) {
        const [x, y, z] = block.position;
        const [tx, tz] = rotatePrefabOffset(x, z, rotation);
        expect(turned.get(blockCellKey(tx, y, tz))).toMatchObject({
          block_type: block.block_type,
          facing: rotateBlockFacing(block.facing!, rotation),
        });
      }
    }
  });

  it("leaves nothing hanging: every block is joined to the ground, and decorations stand on something", () => {
    const { blocks, typeAt } = placed(prefab_id);
    const key = (block: WorldBlockDefinition) => blockCellKey(...block.position);
    const byKey = new Map(blocks.map((block) => [key(block), block]));
    const reached = new Set<string>();
    const queue = blocks.filter((block) => block.position[1] === 0);
    for (let block = queue.pop(); block; block = queue.pop()) {
      if (reached.has(key(block))) {
        continue;
      }
      reached.add(key(block));
      const [x, y, z] = block.position;
      for (const [dx, dy, dz] of [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]] as const) {
        const beside = byKey.get(blockCellKey(x + dx, y + dy, z + dz));
        if (beside) {
          queue.push(beside);
        }
      }
    }
    expect(blocks.filter((block) => !reached.has(key(block)))).toEqual([]);
    for (const { block_type, position: [x, y, z] } of blocks) {
      const { solid } = getBlockTypeDefinition(block_type);
      if (y > 0 && !solid && !isLeafBlockType(block_type)) {
        expect(typeAt(x, y - 1, z)).toBeDefined();
      }
    }
  });

  it("carries leaves on every trunk", () => {
    const { blocks, typeAt } = placed(prefab_id);
    for (const leaf of blocks.filter((block) => isLeafBlockType(block.block_type))) {
      expect(leaf.position[1]).toBeGreaterThanOrEqual(2);
    }
    if (prefab_id === "lumber_yard" || prefab_id === "hay_yard") {
      // Felled logs, posts and cart wheels
      return;
    }
    // A log over a log is a trunk (a lone one is a root)
    const trunks = blocks.filter(
      ({ block_type, position: [x, y, z] }) =>
        block_type.endsWith("_LOG") && y === 0 && typeAt(x, 1, z)?.endsWith("_LOG"),
    );
    const expected: Partial<Record<PrefabId, number>> = { orchard: 7, graveyard: 1, village_green: 1 };
    expect(trunks).toHaveLength(expected[prefab_id] ?? 0);
    for (const { position: [x, , z] } of trunks) {
      let top = 0;
      while (typeAt(x, top, z)?.endsWith("_LOG")) {
        top++;
      }
      expect(isLeafBlockType(typeAt(x, top, z)!)).toBeTrue();
      for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]] as const) {
        expect(isLeafBlockType(typeAt(x + dx, top - 1, z + dz)!)).toBeTrue();
      }
    }
  });
});

describe("what makes each plot", () => {
  it.each(ENCLOSED)("%s: is closed all round but for a way in %i wide", (prefab_id, gate_width, closed_with) => {
    const { bounds: { min, max }, typeAt } = placed(prefab_id);
    const gaps: TCell[] = [];
    for (let x = min[0]; x <= max[0]; x++) {
      for (let z = min[2]; z <= max[2]; z++) {
        if (x !== min[0] && x !== max[0] && z !== min[2] && z !== max[2]) {
          continue;
        }
        const type = typeAt(x, 0, z);
        if (type === undefined) {
          gaps.push([x, z]);
        } else {
          expect(closed_with as readonly BlockType[]).toContain(type);
        }
      }
    }
    const half = (gate_width - 1) / 2;
    expect(gaps).toEqual(Array.from({ length: gate_width }, (_, i): TCell => [i - half, max[2]]));
  });

  it.each(["lily_pond", "hay_yard"] as const)("%s: holds its water inside a closed rim", (prefab_id) => {
    const { ofType, typeAt } = placed(prefab_id);
    const water = ofType("STILL_WATER");
    expect(water.length).toBeGreaterThanOrEqual(prefab_id === "lily_pond" ? 30 : 2);
    for (const { position: [x, y, z] } of water) {
      expect(y).toBe(0);
      for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]] as const) {
        const beside = typeAt(x + dx, 0, z + dz);
        const { solid, shape } = getBlockTypeDefinition(beside!);
        expect(beside === "STILL_WATER" || (solid && shape === "cube")).toBeTrue();
      }
    }
  });

  it("lily pond: lilies on the water, a jetty out over it and benches that look at it", () => {
    const { ofType, typeAt } = placed("lily_pond");
    const afloat = ofType("LILY").filter(({ position: [x, y, z] }) => y === 1 && typeAt(x, 0, z) === "STILL_WATER");
    expect(afloat.length).toBeGreaterThanOrEqual(5);
    expect(typeAt(0, 0, 0)).toBe("OAK_PLANKS");
    expect(typeAt(-1, 0, 0)).toBe("STILL_WATER");
    expect(typeAt(1, 0, 0)).toBe("STILL_WATER");
    const chairs = ofType("OAK_CHAIR");
    expect(chairs).toHaveLength(4);
    expect(chairs.every((chair) => chair.facing === "north")).toBeTrue();
  });

  it("vegetable garden: crops at every stage among tilled soil, all sown on the ground, under a scarecrow", () => {
    const { ofType, typeAt } = placed("vegetable_garden");
    const wheat = ofType("WHEAT");
    const stages = new Set(wheat.map((block) => block.growth_stage));
    expect(stages.size).toBe(getBlockGrowthStageCount("WHEAT")!);
    // A crop's cell is its own tilled soil: it lies on the ground, never on another block
    expect([...wheat, ...ofType("TILLED_SOIL")].every((block) => block.position[1] === 0)).toBeTrue();
    const pumpkins = ofType("PUMPKIN").filter((block) => block.position[1] === 0);
    expect(pumpkins.length).toBeGreaterThanOrEqual(5);
    for (const { position: [x, , z] } of pumpkins) {
      const beside = ([[1, 0], [-1, 0], [0, 1], [0, -1]] as const).map(([dx, dz]) => typeAt(x + dx, 0, z + dz));
      expect(beside).toContain("TILLED_SOIL");
    }
    expect([0, 1, 2].map((y) => typeAt(0, y, -3))).toEqual(["OAK_FENCE", "HAY_BALE", "PUMPKIN"]);
    expect([typeAt(-1, 1, -3), typeAt(1, 1, -3)]).toEqual(["OAK_FENCE", "OAK_FENCE"]);
  });

  it("orchard: apple and cherry trees with berry bushes between, and a basket for the picking", () => {
    const { ofType } = placed("orchard");
    expect(ofType("LEAVES").length).toBeGreaterThan(0);
    expect(ofType("CHERRY_LEAVES").length).toBeGreaterThan(0);
    expect(ofType("BERRY_BUSH").length).toBeGreaterThanOrEqual(4);
    expect(ofType("PICNIC_BASKET")).toHaveLength(1);
  });

  it("hay yard: a stack three bales high, every bale on another block, and a cart on its wheels", () => {
    const { ofType, typeAt } = placed("hay_yard");
    const bales = ofType("HAY_BALE");
    expect(Math.max(...bales.map((bale) => bale.position[1]))).toBe(2);
    for (const { position: [x, y, z] } of bales) {
      expect(y === 0 || typeAt(x, y - 1, z) !== undefined).toBeTrue();
    }
    expect([3, 4, 5].map((x) => typeAt(x, 1, 2))).toEqual(["PINE_PLANKS", "PINE_PLANKS", "PINE_PLANKS"]);
    expect([1, 2, 3].map((z) => typeAt(4, 0, z))).toEqual(["WOOD_LOG", "WOOD_LOG", "WOOD_LOG"]);
  });

  it("graveyard: rows of headstones, some with a flower or a candle before them, under a cross", () => {
    const { bounds, blocks, typeAt } = placed("graveyard");
    const headstones = blocks.filter(
      ({ block_type, position: [x, y, z] }) =>
        getBlockTypeDefinition(block_type).material === "stone" &&
        getBlockTypeDefinition(block_type).solid &&
        y === 0 && x !== 0 && Math.abs(x) < bounds.max[0] && Math.abs(z) < bounds.max[2],
    );
    expect(headstones.length).toBeGreaterThanOrEqual(8);
    const tended = headstones.filter(({ position: [x, , z] }) => {
      const before = typeAt(x, 0, z + 1);
      return before !== undefined && (before === "CANDLES" || isFlowerBlockType(before));
    });
    expect(tended.length).toBeGreaterThanOrEqual(5);
    for (const [x, y] of [[0, 1], [0, 2], [0, 3], [-1, 2], [1, 2]] as const) {
      expect(typeAt(x, y, -3)).toBe("CHISELED_STONE_BRICKS");
    }
  });

  it("village green: benches facing the oak, and a picnic in its shade", () => {
    const { ofType, blocks } = placed("village_green");
    for (const chair of ofType("OAK_CHAIR")) {
      expect(Math.sign(blockFacingStep(chair.facing!)[0])).toBe(-Math.sign(chair.position[0]));
    }
    expect(ofType("PICNIC_BLANKET")).toHaveLength(4);
    const shaded = new Set(
      blocks.filter((b) => isLeafBlockType(b.block_type)).map((b) => `${b.position[0]},${b.position[2]}`),
    );
    expect(ofType("PICNIC_BLANKET").some((b) => shaded.has(`${b.position[0]},${b.position[2]}`))).toBeTrue();
    expect(Math.max(...ofType("LEAVES").map((b) => b.position[0]))).toBe(4);
  });

  it("lumber yard: long log piles, boards kept dry under the lean-to, a stump, a workbench and a fire", () => {
    const { blocks, ofType, typeAt } = placed("lumber_yard");
    expect(blocks.filter((b) => b.block_type.endsWith("_LOG")).length).toBeGreaterThanOrEqual(35);
    for (const { position: [x, y, z] } of ofType("PINE_PLANKS", "OAK_PLANKS", "WEAPON_RACK")) {
      const above = [1, 2, 3, 4].map((up) => typeAt(x, y + up, z));
      expect(above.some((type) => type === "THATCH" || type === "THATCH_STAIRS")).toBeTrue();
    }
    expect(typeAt(3, 0, 1)).toBe("WOOD_LOG");
    expect(typeAt(3, 1, 1)).toBeUndefined();
    expect(ofType("WORKBENCH")).toHaveLength(1);
    expect(ofType("CAMPFIRE")).toHaveLength(1);
  });

  it("wayside shrine: candles in a niche open to the front, under its roof", () => {
    const { ofType, typeAt } = placed("wayside_shrine");
    expect(ofType("CANDLES")).toHaveLength(1);
    expect(typeAt(0, 2, -1)).toBe("CANDLES");
    expect(typeAt(0, 1, -1)).toBe("CHISELED_STONE_BRICKS");
    expect(typeAt(0, 3, -1)).toBe("STONE_BRICKS");
    expect(typeAt(0, 2, 0)).toBeUndefined();
  });

  it("every one is lit at night", () => {
    for (const prefab_id of PLOTS) {
      expect(placed(prefab_id).ofType("LANTERN").length).toBeGreaterThan(0);
    }
  });
});
