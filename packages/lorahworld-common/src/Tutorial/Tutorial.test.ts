import { describe, expect, test } from "bun:test";
import { z } from "zod";
import ChunkCoordinates from "@/ChunkCoordinates";
import MockServerConfig from "@/tests/MockServerConfig";
import { blockCellKey, type WorldBlockDefinition } from "@/Blocks/Block";
import { getBlockTypeDefinition } from "@/Blocks/BlockType";
import { getMobTypeDefinition, MOB_TYPES } from "@/Combat/MobType";
import { getItemTypeDefinition } from "@/Inventory/item-type-registry";
import { getPrefabDefinition } from "@/Prefabs/prefabs/registry";
import { dungeonGateApproaches, dungeonGateFootprint } from "@/Dungeons/dungeon-gate";
import type { HeightfieldTerrainDefinition } from "@/Terrain";
import {
  isKnownTerrainGeneratorId,
  listTerrainGeneratorIds,
  resolveTerrainGenerator,
} from "@/Terrain/ChunkTerrainGenerator";
import { terracedRise } from "./valley/valley-ground";
import {
  TUTORIAL_GAMEPAD_TOKENS,
  TUTORIAL_STEPS,
  TUTORIAL_TERRAIN_GENERATOR_ID,
  FIRST_TUTORIAL_STEP_ID,
  VALLEY_AREAS,
  VALLEY_ARMOURY,
  VALLEY_BUILDINGS,
  VALLEY_CRAG_BAND,
  VALLEY_CRAG_HEIGHT,
  VALLEY_ENTRY_CELLS,
  VALLEY_LAMP_POSTS,
  VALLEY_RIM_HEIGHT,
  VALLEY_SQUARE,
  VALLEY_TERRACE,
  VALLEY_TERRACE_STEPS,
  VALLEY_TRAINING_YARD,
  getTutorialLayout,
  getTutorialStepDefinition,
  isValleyCragCell,
  isValleyRoadCell,
  nextTutorialStepId,
  tutorialAreaAt,
  tutorialAreaIds,
  tutorialStepIds,
  isTutorialStepId,
  RETIRED_TUTORIAL_STEP_IDS,
  createTutorialProgressSchema,
  tutorialNpcStates,
  valleyBlocks,
  valleyColumnGround,
  valleyEdgeDistance,
  valleyGroundHeight,
  type ITutorialLayout,
} from "@/Tutorial";

const layout: ITutorialLayout = getTutorialLayout();
const blocks: readonly WorldBlockDefinition[] = valleyBlocks();
const blockAt = new Map(blocks.map((block) => [blockCellKey(...block.position), block]));

function solidStackTop(x: number, z: number, from: number): number {
  let top = from;
  while (blockAt.has(blockCellKey(x, top, z)) && getBlockTypeDefinition(blockAt.get(blockCellKey(x, top, z))!.block_type).solid) {
    top += 1;
  }
  return top;
}

describe("the tutorial vale's plan", () => {
  test("lands new characters on the meadow's level plaza", () => {
    expect(layout.entry).toEqual(VALLEY_ENTRY_CELLS);
    for (const [x, y, z] of layout.entry) {
      expect(valleyColumnGround(x, z)).toEqual({ min: y, max: y });
      expect(blockAt.has(blockCellKey(x, y, z))).toBe(false);
    }
  });

  test("raises the terrace two blocks, walled all round, with one step up at its west end", () => {
    const { min_x, min_z, max_x, max_z, height } = VALLEY_TERRACE;
    expect(valleyGroundHeight(min_x + 5, min_z + 5)).toBe(height);
    for (let x = min_x; x <= max_x; x++) {
      for (let z = min_z; z <= max_z; z++) {
        const edge = x === min_x || x === max_x || z === min_z || z === max_z;
        if (edge) {
          // The retaining wall stands from the floor to the terrace's top
          expect(solidStackTop(x, z, 0)).toBeGreaterThanOrEqual(height);
        }
      }
    }
    for (const [x, y, z] of VALLEY_TERRACE_STEPS) {
      expect(y).toBe(0);
      expect(blockAt.get(blockCellKey(x, 0, z))?.block_type).toBe("COBBLESTONE");
      expect(blockAt.has(blockCellKey(x, 1, z))).toBe(false);
      expect(x).toBe(min_x - 1);
    }
  });

  test("stands the armoury and the training yard on the terrace, the dummies inside the fence", () => {
    const { min, max } = getPrefabDefinition(VALLEY_ARMOURY.prefab_id).bounds({
      anchor: [VALLEY_ARMOURY.x, VALLEY_TERRACE.height, VALLEY_ARMOURY.z],
      rotation: VALLEY_ARMOURY.rotation,
      seed: 0,
    });
    expect(min[0]).toBeGreaterThan(VALLEY_TERRACE.min_x);
    expect(max[0]).toBeLessThan(VALLEY_TERRACE.max_x);
    expect(min[2]).toBeGreaterThan(VALLEY_TERRACE.min_z);
    expect(max[2]).toBeLessThan(VALLEY_TERRACE.max_z);
    const yard = VALLEY_TRAINING_YARD;
    for (const post of layout.dummies) {
      const [x, y, z] = post.cell;
      expect(y).toBe(VALLEY_TERRACE.height);
      expect(x > yard.min_x && x < yard.max_x && z > yard.min_z && z < yard.max_z).toBe(true);
      expect(blockAt.has(blockCellKey(x, y, z))).toBe(false);
    }
    // The gate lets players into the yard
    for (let z = yard.gate_min_z; z <= yard.gate_max_z; z++) {
      expect(blockAt.has(blockCellKey(yard.min_x, VALLEY_TERRACE.height, z))).toBe(false);
    }
  });

  test("builds the village on level pads on the valley floor", () => {
    for (const building of VALLEY_BUILDINGS) {
      const { min, max } = getPrefabDefinition(building.prefab_id).bounds({
        anchor: [building.x, 0, building.z],
        rotation: building.rotation,
        seed: 0,
      });
      for (let x = min[0]; x <= max[0]; x++) {
        for (let z = min[2]; z <= max[2]; z++) {
          expect(valleyColumnGround(x, z)).toEqual({ min: 0, max: 0 });
        }
      }
      // ...not up the walls
      expect(valleyEdgeDistance(building.x, building.z)).toBeLessThan(0);
    }
  });

  test("never lets two of the village's buildings stand in one another, a block apart at least", () => {
    const footprints = VALLEY_BUILDINGS.map((building) =>
      getPrefabDefinition(building.prefab_id).bounds({
        anchor: [building.x, 0, building.z],
        rotation: building.rotation,
        seed: 0,
      }),
    );
    footprints.forEach((a, i) => {
      footprints.slice(i + 1).forEach((b) => {
        const apart: boolean = a.max[0] < b.min[0] || b.max[0] < a.min[0] || a.max[2] < b.min[2] || b.max[2] < a.min[2];
        expect(apart).toBeTrue();
      });
    });
  });

  test("gives the square a fountain in its middle, ringed by market stalls facing it", () => {
    const fountain = VALLEY_BUILDINGS.find((building) => building.prefab_id === "village_fountain")!;
    expect([fountain.x, fountain.z]).toEqual([VALLEY_SQUARE.x, VALLEY_SQUARE.z]);
    const fountains = blocks.filter((block) => block.block_type === "FOUNTAIN");
    expect(fountains).toHaveLength(1);
    expect(fountains[0]!.position).toEqual([VALLEY_SQUARE.x, 2, VALLEY_SQUARE.z]);
    const stalls = VALLEY_BUILDINGS.filter((building) => building.prefab_id === "market_stall");
    expect(stalls.length).toBeGreaterThanOrEqual(2);
    for (const stall of stalls) {
      // Its front (south, turned) looks towards the fountain
      const towards = Math.sign(fountain.z - stall.z);
      expect(stall.rotation).toBe(towards > 0 ? 0 : 2);
      expect(Math.hypot(stall.x - fountain.x, stall.z - fountain.z)).toBeLessThan(VALLEY_SQUARE.radius + 4);
    }
  });

  test("lights the road with lamp posts beside it, never on it", () => {
    for (const [x, y, z] of VALLEY_LAMP_POSTS) {
      expect(blockAt.get(blockCellKey(x, y, z))?.block_type).toBe("OAK_FENCE");
      expect(blockAt.get(blockCellKey(x, y + 1, z))?.block_type).toBe("LANTERN");
      expect(isValleyRoadCell(x, z)).toBeFalse();
      expect(valleyEdgeDistance(x + 0.5, z + 0.5)).toBeLessThan(0);
      // ...but near it
      let near = false;
      for (let dx = -3; dx <= 3; dx++) {
        for (let dz = -3; dz <= 3; dz++) {
          near ||= isValleyRoadCell(x + dx, z + dz);
        }
      }
      expect(near).toBeTrue();
    }
  });

  test("keeps the rift's arch and its approaches clear, on level ground", () => {
    const y = layout.rift.anchor[1];
    for (const [x, z] of [...dungeonGateFootprint(layout.rift), ...dungeonGateApproaches(layout.rift)]) {
      for (let up = 0; up < 5; up++) {
        expect(blockAt.has(blockCellKey(x, y + up, z))).toBe(false);
      }
      expect(valleyColumnGround(x, z)).toEqual({ min: y, max: y });
    }
  });

  test("puts every area on the course, apart from one another", () => {
    for (const area_id of tutorialAreaIds) {
      const area = VALLEY_AREAS[area_id];
      for (let x = area.min_x; x <= area.max_x; x++) {
        for (let z = area.min_z; z <= area.max_z; z++) {
          expect(tutorialAreaAt(layout, x, z)).toBe(area_id);
        }
      }
    }
    // The terrace's areas are on its top
    for (const area_id of ["terrace", "armoury"] as const) {
      const area = VALLEY_AREAS[area_id];
      expect(valleyGroundHeight(area.min_x + 0.5, area.min_z + 0.5)).toBe(VALLEY_TERRACE.height);
    }
  });

  test("is a deep valley: its walls rise to the rim, crowned by crags too tall to climb", () => {
    expect(valleyGroundHeight(62, 34 - 17 - 17)).toBeGreaterThanOrEqual(VALLEY_RIM_HEIGHT);
    for (const block of blocks) {
      const [x, , z] = block.position;
      if (!isValleyCragCell(x, z)) {
        continue;
      }
      // Every crag stands its least height above the highest ground beside it
      const top = solidStackTop(x, z, Math.floor(valleyColumnGround(x, z).min + 1e-6));
      for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]] as const) {
        if (!isValleyCragCell(x + dx, z + dz)) {
          expect(top - valleyColumnGround(x + dx, z + dz).max).toBeGreaterThanOrEqual(VALLEY_CRAG_HEIGHT[0] - 0.01);
        }
      }
    }
  });

  test("keeps everyone in: no way on foot from the meadow gets past the crags", () => {
    // Smooth ground can be climbed however steep, so only the crags hold
    // anyone in: flood out from the meadow over every column that is not
    // one, and nothing beyond the crags is ever reached
    const [sx, , sz] = layout.entry[0]!;
    const seen = new Set<string>([`${sx},${sz}`]);
    const queue: [number, number][] = [[sx, sz]];
    let furthest = -Infinity;
    while (queue.length > 0) {
      const [x, z] = queue.pop()!;
      furthest = Math.max(furthest, valleyEdgeDistance(x + 0.5, z + 0.5));
      for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]] as const) {
        const key = `${x + dx},${z + dz}`;
        if (seen.has(key) || isValleyCragCell(x + dx, z + dz)) {
          continue;
        }
        seen.add(key);
        queue.push([x + dx, z + dz]);
        expect(seen.size).toBeLessThan(40_000);
      }
    }
    expect(furthest).toBeLessThan(VALLEY_CRAG_BAND[0]);
  });
});

describe("the tutorial's steps", () => {
  test("run wake, elder, jump, arm, fight, seer, rift — every id once, the rift last", () => {
    expect(TUTORIAL_STEPS.map((step) => step.step_id)).toEqual([...tutorialStepIds]);
    expect(FIRST_TUTORIAL_STEP_ID).toBe("wake");
    expect(TUTORIAL_STEPS.at(-1)!.goal.kind).toBe("rift");
    expect(TUTORIAL_STEPS.filter((step) => step.goal.kind === "rift")).toHaveLength(1);
    expect(nextTutorialStepId("rift")).toBeNull();
    expect(nextTutorialStepId("wake")).toBe("elder");
  });

  test("send each reach step to its own area, in the course's order", () => {
    const areas = TUTORIAL_STEPS.flatMap((step) => (step.goal.kind === "reach" ? [step.goal.area] : []));
    expect(areas).toEqual(["terrace"]);
  });

  test("send each talk step to someone standing in the vale, in the course's order", () => {
    const talks = TUTORIAL_STEPS.flatMap((step) => (step.goal.kind === "talk" ? [step.goal.npc_type_id] : []));
    expect(talks).toEqual(["wren", "elder_maren", "captain_brannoc", "seer_ilsa"]);
    for (const npc_type_id of talks) {
      expect(layout.npcs.filter((npc) => npc.npc_type_id === npc_type_id)).toHaveLength(1);
    }
  });

  test("resume a character saved on a retired step at its successor", () => {
    const schema = createTutorialProgressSchema(z);
    for (const [retired, successor] of Object.entries(RETIRED_TUTORIAL_STEP_IDS)) {
      expect(isTutorialStepId(retired)).toBe(false);
      expect(schema.parse({ step_id: retired, defeated: 0 })).toEqual({ step_id: successor, defeated: 0 });
    }
    expect(schema.parse({ step_id: "walk", defeated: 0 }).step_id).toBe("elder");
    expect(schema.safeParse({ step_id: "nowhere", defeated: 0 }).success).toBe(false);
  });

  test("word every direction for a keyboard and a touch screen", () => {
    for (const step of TUTORIAL_STEPS) {
      expect(step.title.length).toBeGreaterThan(0);
      expect(step.instructions.length).toBeGreaterThan(0);
      for (const line of step.instructions) {
        expect(line.keyboard.length).toBeGreaterThan(0);
        expect(line.touch.length).toBeGreaterThan(0);
      }
    }
  });

  test("word a direction that names controls for a gamepad too, naming buttons by token", () => {
    const known: ReadonlySet<string> = new Set(TUTORIAL_GAMEPAD_TOKENS);
    for (const step of TUTORIAL_STEPS) {
      for (const line of step.instructions) {
        if (line.keyboard !== line.touch) {
          expect(line.gamepad?.length ?? 0).toBeGreaterThan(0);
        }
        for (const [, token] of (line.gamepad ?? "").matchAll(/\{(\w+)\}/g)) {
          expect(known.has(token ?? "")).toBe(true);
        }
      }
    }
  });

  test("hand out real items, and ask for a mob that is there to be fought", () => {
    for (const step of TUTORIAL_STEPS) {
      for (const grant of step.grants ?? []) {
        expect(getItemTypeDefinition(grant.item_type_id).item_type_id).toBe(grant.item_type_id);
        expect(grant.quantity).toBeGreaterThan(0);
      }
      if (step.goal.kind === "defeat") {
        const goal = step.goal;
        expect(layout.dummies.filter((spawn) => spawn.mob_type_id === goal.mob_type_id).length).toBeGreaterThan(0);
      }
    }
    expect(getTutorialStepDefinition("arm").grants?.map((grant) => grant.item_type_id)).toContain("iron_sword");
  });
});

describe("the vale's people", () => {
  test("stand on the ground, off the road, clear of every block — one of each", () => {
    const blocks = new Set(valleyBlocks().map((block) => blockCellKey(...block.position)));
    for (const npc of layout.npcs) {
      const [x, y, z] = npc.position;
      const cell_x: number = Math.floor(x);
      const cell_z: number = Math.floor(z);
      expect(y).toBeCloseTo(valleyGroundHeight(x, z), 6);
      expect(isValleyRoadCell(cell_x, cell_z)).toBe(false);
      for (const dy of [0, 1]) {
        expect(blocks.has(blockCellKey(cell_x, Math.floor(y) + dy, cell_z))).toBe(false);
      }
      expect(Number.isFinite(npc.facing_yaw)).toBe(true);
    }
    expect(new Set(layout.npcs.map((npc) => npc.npc_type_id)).size).toBe(layout.npcs.length);
    expect(new Set(layout.npcs.map((npc) => npc.npc_id)).size).toBe(layout.npcs.length);
  });

  test("face the way the plan says: Wren looks at the arrival cells", () => {
    const wren = layout.npcs.find((npc) => npc.npc_type_id === "wren")!;
    const forward: [number, number] = [Math.sin(wren.facing_yaw), Math.cos(wren.facing_yaw)];
    const [ex, , ez] = VALLEY_ENTRY_CELLS[4]!;
    const toEntry: [number, number] = [ex + 0.5 - wren.position[0], ez + 0.5 - wren.position[2]];
    const length: number = Math.hypot(...toEntry);
    expect(forward[0] * (toEntry[0] / length) + forward[1] * (toEntry[1] / length)).toBeGreaterThan(0.95);
  });

  test("are a tutorial world's from the start", () => {
    const states = tutorialNpcStates();
    expect(Object.keys(states).sort()).toEqual(layout.npcs.map((npc) => npc.npc_id).sort());
  });
});

describe("the training dummy", () => {
  test("stands still, never fights back and never spawns on its own", () => {
    const dummy = getMobTypeDefinition("training_dummy");
    expect(dummy.stationary).toBe(true);
    expect(dummy.temperament).toBe("passive");
    expect(dummy.move_speed).toBe(0);
    expect(dummy.wander_speed).toBe(0);
    expect(dummy.attack_damage).toBe(0);
    expect(dummy.spawn_weight).toBe(0);
    expect(dummy.loot).toBeUndefined();
    // The only stationary mob
    expect(Object.values(MOB_TYPES).filter((type) => type.stationary)).toHaveLength(1);
  });
});

describe("the tutorial's terrain generator", () => {
  const generator = resolveTerrainGenerator(TUTORIAL_TERRAIN_GENERATOR_ID);
  const context = { config: MockServerConfig, seed: 1234, isTerrainIdTaken: () => false };
  const chunk_size = MockServerConfig.chunk_size;

  test("resolves, but is not offered for new worlds", () => {
    expect(isKnownTerrainGeneratorId(TUTORIAL_TERRAIN_GENERATOR_ID)).toBe(true);
    expect(listTerrainGeneratorIds()).not.toContain(TUTORIAL_TERRAIN_GENERATOR_ID);
  });

  test("lays every chunk as one smooth tile of the valley's ground, the pond's water where it lies", () => {
    const tile = generator.generateChunkTerrain(
      new ChunkCoordinates({ chunk_x: 3, chunk_y: 2, chunk_size }),
      context,
    )[0] as HeightfieldTerrainDefinition;
    expect(tile.geometry_type).toBe("heightfield");
    expect(tile.water?.level).toBeLessThan(0);
    const dry = generator.generateChunkTerrain(
      new ChunkCoordinates({ chunk_x: 9, chunk_y: 3, chunk_size }),
      context,
    )[0] as HeightfieldTerrainDefinition;
    expect(dry.water).toBeNull();
    // The road and the square show
    const square = generator.generateChunkTerrain(
      new ChunkCoordinates({ chunk_x: 6, chunk_y: 3, chunk_size }),
      context,
    )[0] as HeightfieldTerrainDefinition;
    expect(square.surface_patches?.map((patch) => patch.terrain_type)).toContain("GRAVEL");
  });

  test("hands each chunk its own blocks: in its footprint, every block once", () => {
    const seen = new Set<string>();
    let total = 0;
    for (let chunk_x = -4; chunk_x <= 17; chunk_x++) {
      for (let chunk_y = -4; chunk_y <= 10; chunk_y++) {
        for (const block of generator.generateChunkBlocks?.(new ChunkCoordinates({ chunk_x, chunk_y, chunk_size }), context) ?? []) {
          const [x, y, z] = block.position;
          expect(Math.floor(x / chunk_size)).toBe(chunk_x);
          expect(Math.floor(z / chunk_size)).toBe(chunk_y);
          const key: string = blockCellKey(x, y, z);
          expect(seen.has(key)).toBe(false);
          seen.add(key);
          total += 1;
        }
      }
    }
    expect(total).toBe(blocks.length);
    // The well stands in the square, the armoury on the terrace
    expect(blocks.some((block) => block.block_type === "OAK_FENCE")).toBe(true);
    const well = blocks.filter((block) => Math.abs(block.position[0] - 62) <= 3 && Math.abs(block.position[2] - 34) <= 2);
    expect(well.length).toBeGreaterThan(5);
  });

  test("is the same vale whatever the seed", () => {
    const coords = new ChunkCoordinates({ chunk_x: 5, chunk_y: 2, chunk_size });
    const strip = (terrains: ReturnType<typeof generator.generateChunkTerrain>) =>
      terrains.map(({ id: _id, ...rest }) => rest);
    expect(strip(generator.generateChunkTerrain(coords, { ...context, seed: 1 }))).toEqual(
      strip(generator.generateChunkTerrain(coords, { ...context, seed: 99 })),
    );
  });
});

describe("the valley's cliffs", () => {
  test("climb in ledges and still reach the rim", () => {
    expect(terracedRise(0, 5)).toBe(0);
    expect(terracedRise(1, 5)).toBe(1);
    // Level for the first part of each step...
    expect(terracedRise(0.25, 5)).toBe(0.2);
    expect(terracedRise(0.27, 5)).toBe(0.2);
    // ...never falling back
    let previous = 0;
    for (let i = 0; i <= 1000; i++) {
      const value = terracedRise(i / 1000, 5);
      expect(value).toBeGreaterThanOrEqual(previous - 1e-12);
      previous = value;
    }
  });
});
