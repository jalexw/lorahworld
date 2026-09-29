// The Flower Field spell end to end in the builder — learned, bound to the
// healing staff and cast — plus the pure pieces behind it: which cells
// around the caster may bloom, and how a field is planned.

import { describe, expect, test } from "bun:test";
import LorahworldServerGameStateBuilder from "./game-state-builder";
import type { ILorahworldServerGameState } from "./game-state-schema";
import MockServerConfig from "@/tests/MockServerConfig";
import logger from "@/tests/TestsLogger";
import { giveInventoryItem } from "@/tests/giveInventoryItem";
import { DefaultCharacterAppearance } from "@/player";
import type { TerrainDefinition, TerrainType } from "@/Terrain";
import { createWorldBlock, type BlockCellPosition } from "@/Blocks/Block";
import { getWorldBlock, setWorldBlock } from "@/Blocks/WorldBlockData";
import { isFlowerBlockType } from "@/Blocks/flower-block-types";
import type { TBlockPlacedLogEntry } from "@/Blocks/BlockEditLogEntry";
import { getSpellDefinition, type SpellFlowerFieldConfig } from "@/Combat/Spell";
import { getExperienceForSkillLevel } from "@/SkillTrees";
import { createSeededRandom } from "@/Terrain/ChunkTerrainGenerator/seeded-random";
import { listFlowerFieldCells } from "./simulation/flower-field-cells";
import { planFlowerField } from "./simulation/flower-field";

const UID = "11111111-1111-4111-8111-111111111111";
const config = MockServerConfig;
const FIELD = getSpellDefinition("flower_field").effect as SpellFlowerFieldConfig;

function tile(
  terrain_type: TerrainType,
  origin: [number, number, number],
  size: number,
  geometry: "flat" | "ramp" = "flat",
): TerrainDefinition {
  const base = {
    type: "terrain" as const,
    terrain_type,
    id: crypto.randomUUID(),
    width: size,
    length: size,
    origin,
  };
  return geometry === "flat"
    ? { ...base, geometry_type: "flat" }
    : { ...base, geometry_type: "shallow_ramp", ascending: "east", rise: 1 };
}

/** Replace the world's terrain with these tiles, indexed under their chunks. */
function setTerrain(state: ILorahworldServerGameState, tiles: readonly TerrainDefinition[]): void {
  state.terrain = { terrains: {}, chunks: {} };
  for (const terrain of tiles) {
    state.terrain.terrains[terrain.id] = terrain;
    const chunk_x = Math.floor(terrain.origin[0] / config.chunk_size);
    const chunk_y = Math.floor(terrain.origin[2] / config.chunk_size);
    const key = `(${chunk_x},${chunk_y})` as const;
    state.terrain.chunks[key] = [...(state.terrain.chunks[key] ?? []), terrain.id];
  }
}

/** Grass everywhere round the origin: four chunk-sized tiles meeting at (0, 0). */
function meadow(terrain_type: TerrainType = "GRASS"): TerrainDefinition[] {
  const size = config.chunk_size;
  return [
    tile(terrain_type, [-size, 0, -size], size),
    tile(terrain_type, [0, 0, -size], size),
    tile(terrain_type, [-size, 0, 0], size),
    tile(terrain_type, [0, 0, 0], size),
  ];
}

function casterWithFlowerField(): LorahworldServerGameStateBuilder {
  const builder = LorahworldServerGameStateBuilder.defaultGameStateBuilder({
    world_id: "example",
    config,
    logger,
  }) as LorahworldServerGameStateBuilder;
  builder.joinGame({
    type: "join",
    uid: UID,
    character: {
      character_id: crypto.randomUUID(),
      owner_uid: UID,
      name: "florist",
      appearance: DefaultCharacterAppearance,
    },
  });
  builder.spawnPlayerImmediate(UID);
  const state = builder.exportState();
  state.player_positions[UID]!.position = [0.5, 0, 0.5];
  state.player_skills[UID] = {
    life_magic: { experience: getExperienceForSkillLevel(3), ranks: { flower_field: 1 } },
  };
  giveInventoryItem(state, UID, "healing_staff", 1, 0);
  builder.applySetItemAbility({
    type: "setItemAbility",
    uid: UID,
    inventory_slot: 0,
    ability_slot: 0,
    skill_id: "flower_field",
    timestamp: 1,
  });
  builder.drainInventoryLog();
  return builder;
}

function castFlowerField(builder: LorahworldServerGameStateBuilder): TBlockPlacedLogEntry[] {
  builder.applyCastSpell({
    type: "castSpell",
    uid: UID,
    spell_id: "flower_field",
    inventory_slot: 0,
    yaw: 0,
    pitch: 0,
    timestamp: 1,
  });
  return builder
    .drainBlockEdits()
    .filter((entry): entry is TBlockPlacedLogEntry => entry.kind === "blockPlaced");
}

describe("the Flower Field spell", () => {
  test("grows a clumped field of flowers on the grass round the caster, for its mana", () => {
    const builder = casterWithFlowerField();
    const state = builder.exportState();
    setTerrain(state, meadow());
    const mana_before = state.player_states[UID]!.mana;
    const placed = castFlowerField(builder);
    expect(placed.length).toBe(FIELD.max_flowers);
    const kinds = new Set(placed.map((entry) => entry.block.block_type));
    expect(kinds.size).toBeGreaterThanOrEqual(1);
    expect(kinds.size).toBeLessThanOrEqual(FIELD.clumps);
    const cells = new Set<string>();
    for (const { block, by_uid } of placed) {
      expect(by_uid).toBe(UID);
      expect(isFlowerBlockType(block.block_type)).toBeTrue();
      const [x, y, z] = block.position;
      expect(y).toBe(0); // resting on the grass
      expect(Math.hypot(x + 0.5 - 0.5, z + 0.5 - 0.5)).toBeLessThanOrEqual(FIELD.radius);
      expect(getWorldBlock(state.blocks, block.position)?.block_type).toBe(block.block_type);
      cells.add(block.position.join(","));
    }
    expect(cells.size).toBe(placed.length);
    expect(state.player_states[UID]!.mana).toBeLessThan(mana_before);
    expect(state.player_states[UID]!.cast_ready_tick).toBeGreaterThan(state.server_tick);
  });

  test("keeps its mana where no grass lies within reach", () => {
    const builder = casterWithFlowerField();
    const state = builder.exportState();
    setTerrain(state, meadow("STONE"));
    const mana_before = state.player_states[UID]!.mana;
    expect(castFlowerField(builder)).toHaveLength(0);
    expect(state.player_states[UID]!.mana).toBe(mana_before);
  });

  test("needs the spell learned and bound", () => {
    const builder = casterWithFlowerField();
    const state = builder.exportState();
    setTerrain(state, meadow());
    state.player_skills[UID] = {};
    expect(castFlowerField(builder)).toHaveLength(0);
  });
});

describe("listFlowerFieldCells", () => {
  test("lists the empty, level grass cells within the radius", () => {
    const builder = casterWithFlowerField();
    const state = builder.exportState();
    const size = config.chunk_size;
    setTerrain(state, [
      tile("GRASS", [0, 0, 0], size),
      tile("SAND", [-size, 0, 0], size),
      tile("GRASS", [0, 0, -size], size, "ramp"),
      tile("DRY_GRASS", [-size, 0, -size], size),
    ]);
    setWorldBlock(state.blocks, createWorldBlock("DIRT", [1, 0, 1]), size);
    const cells = listFlowerFieldCells(state, size, [0, 0, 0], 3);
    const keys = new Set(cells.map((cell) => cell.join(",")));
    expect(keys.has("0,0,0")).toBeTrue(); // grass
    expect(keys.has("-1,0,-1")).toBeTrue(); // dry grass
    expect(keys.has("-1,0,0")).toBeFalse(); // sand
    expect(keys.has("0,0,-1")).toBeFalse(); // a ramp
    expect(keys.has("1,0,1")).toBeFalse(); // already holds a block
    expect(keys.has("3,0,0")).toBeFalse(); // centre 3.5 away
    for (const [x, y, z] of cells) {
      expect(y).toBe(0);
      expect(Math.hypot(x + 0.5, z + 0.5)).toBeLessThanOrEqual(3);
    }
  });

  test("skips grass far above or below the caster, and lists nothing for no radius", () => {
    const builder = casterWithFlowerField();
    const state = builder.exportState();
    setTerrain(state, [tile("GRASS", [0, 6, 0], config.chunk_size)]);
    expect(listFlowerFieldCells(state, config.chunk_size, [1, 0, 1], 4)).toHaveLength(0);
    expect(listFlowerFieldCells(state, config.chunk_size, [1, 6, 1], 4).length).toBeGreaterThan(0);
    expect(listFlowerFieldCells(state, config.chunk_size, [1, 6, 1], 0)).toHaveLength(0);
  });
});

describe("planFlowerField", () => {
  const cells: BlockCellPosition[] = [];
  for (let x = -4; x <= 4; x++) {
    for (let z = -4; z <= 4; z++) {
      cells.push([x, 0, z]);
    }
  }

  test("plants up to its count in distinct cells, the same for the same rolls", () => {
    const plan = planFlowerField(cells, FIELD, createSeededRandom(1));
    expect(plan).toHaveLength(FIELD.max_flowers);
    expect(new Set(plan.map(({ cell }) => cell.join(","))).size).toBe(plan.length);
    expect(planFlowerField(cells, FIELD, createSeededRandom(1))).toEqual(plan);
    expect(planFlowerField(cells.slice(0, 5), FIELD, createSeededRandom(1))).toHaveLength(5);
    expect(planFlowerField([], FIELD, createSeededRandom(1))).toEqual([]);
  });

  test("grows each kind in its own clump: every flower is its nearest heart's kind", () => {
    for (let stream = 0; stream < 50; stream++) {
      const plan = planFlowerField(cells, FIELD, createSeededRandom(stream));
      const kinds = new Set(plan.map(({ block_type }) => block_type));
      expect(kinds.size).toBeLessThanOrEqual(FIELD.clumps);
      // The hearts are the first planted cells, one per kind
      const hearts = plan.slice(0, FIELD.clumps);
      for (const { block_type, cell } of plan) {
        const distances = hearts.map(
          (heart) => (heart.cell[0] - cell[0]) ** 2 + (heart.cell[2] - cell[2]) ** 2,
        );
        const nearest = distances.indexOf(Math.min(...distances));
        expect(block_type).toBe(hearts[nearest]!.block_type);
      }
    }
  });

  test("mixes only the flowers the spell lists", () => {
    const roses: SpellFlowerFieldConfig = { ...FIELD, flowers: ["ROSE"] };
    const plan = planFlowerField(cells, roses, createSeededRandom(3));
    expect(plan.every(({ block_type }) => block_type === "ROSE")).toBeTrue();
  });
});
