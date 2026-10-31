import { describe, expect, test } from "bun:test";
import ChunkCoordinates from "@/ChunkCoordinates";
import MockServerConfig from "@/tests/MockServerConfig";
import { getBlockTypeDefinition } from "@/Blocks/BlockType";
import type { WorldBlockDefinition } from "@/Blocks/Block";
import { getMobTypeDefinition, MOB_TYPES } from "@/Combat/MobType";
import { getItemTypeDefinition } from "@/Inventory/item-type-registry";
import {
  isKnownTerrainGeneratorId,
  listTerrainGeneratorIds,
  resolveTerrainGenerator,
} from "@/Terrain/ChunkTerrainGenerator";
import { isDungeonWallTile, type DungeonTile } from "@/Dungeons/DungeonLayout";
import { dungeonTileGround } from "@/Dungeons/dungeon-layout-features";
import { exitGateRoomTiles } from "@/Dungeons/parse-dungeon-map";
import {
  TUTORIAL_AREAS,
  TUTORIAL_MAP,
  TUTORIAL_STEPS,
  TUTORIAL_TERRAIN_GENERATOR_ID,
  TUTORIAL_WALL_HEIGHT,
  TUTORIAL_FLOOR_TERRAIN_TYPE,
  FIRST_TUTORIAL_STEP_ID,
  getTutorialLayout,
  getTutorialStepDefinition,
  nextTutorialStepId,
  parseTutorialMap,
  tutorialAreaAt,
  tutorialAreaIds,
  tutorialStepIds,
  type ITutorialLayout,
  type TutorialAreaId,
} from "@/Tutorial";

const layout: ITutorialLayout = getTutorialLayout();

/** The earth blocks a ledge is stacked of (anything else solid is in the way). */
const LEDGE_BLOCKS: ReadonlySet<string> = new Set(["GRASS_BLOCK", "DIRT"]);

/** How high a player stands on a tile: the ground, plus a ledge's stacked blocks. */
function levelAt(col: number, row: number): number {
  const ground: number = dungeonTileGround(layout, TUTORIAL_FLOOR_TERRAIN_TYPE, col, row).level;
  const stacked = new Set(
    (layout.features?.blocks ?? [])
      .filter((block) => block.tile[0] === col && block.tile[1] === row && LEDGE_BLOCKS.has(block.block_type))
      .map((block) => block.up),
  );
  let level: number = ground;
  while (stacked.has(level)) {
    level += 1;
  }
  return level;
}

/** Tiles a player cannot stand on: walls, and tiles a solid block (not a ledge's) stands on. */
function blockedTiles(): Set<string> {
  const blocked = new Set<string>();
  for (const block of layout.features?.blocks ?? []) {
    const [col, row] = block.tile;
    if (
      getBlockTypeDefinition(block.block_type).solid &&
      !LEDGE_BLOCKS.has(block.block_type) &&
      block.up === levelAt(col, row)
    ) {
      blocked.add(`${col},${row}`);
    }
  }
  return blocked;
}

/**
 * Every tile reachable on foot from `from`: a step to a neighbour that is
 * not a wall or blocked, up at most one level (a jump) or down any drop.
 * Tiles in `avoid` are never stepped on.
 */
function reachableFrom(from: readonly DungeonTile[], avoid: ReadonlySet<string> = new Set()): Set<string> {
  const blocked = blockedTiles();
  const seen = new Set<string>(from.map(([c, r]) => `${c},${r}`));
  const queue: DungeonTile[] = [...from];
  while (queue.length > 0) {
    const [col, row] = queue.shift()!;
    for (const [dc, dr] of [[1, 0], [-1, 0], [0, 1], [0, -1]] as const) {
      const next: DungeonTile = [col + dc, row + dr];
      const key = `${next[0]},${next[1]}`;
      if (
        seen.has(key) ||
        avoid.has(key) ||
        blocked.has(key) ||
        isDungeonWallTile(layout, next[0], next[1]) ||
        levelAt(next[0], next[1]) - levelAt(col, row) > 1
      ) {
        continue;
      }
      seen.add(key);
      queue.push(next);
    }
  }
  return seen;
}

function areaTiles(area_id: TutorialAreaId): DungeonTile[] {
  const area = TUTORIAL_AREAS[area_id];
  const tiles: DungeonTile[] = [];
  for (let row = area.row; row < area.row + area.depth; row++) {
    for (let col = area.col; col < area.col + area.width; col++) {
      tiles.push([col, row]);
    }
  }
  return tiles;
}

function keysOf(tiles: readonly DungeonTile[]): Set<string> {
  return new Set(tiles.map(([c, r]) => `${c},${r}`));
}

describe("the tutorial vale's layout", () => {
  test("is the hand-drawn map: 40 × 30, an arrival glade, one rift and four dummies", () => {
    expect(layout.width).toBe(40);
    expect(layout.depth).toBe(30);
    expect(TUTORIAL_MAP.every((row) => row.length === 40)).toBe(true);
    expect(layout.entry).toHaveLength(9);
    expect(layout.exit).toEqual([10, 26]);
    expect(layout.monsters).toHaveLength(4);
    for (const spawn of layout.monsters) {
      expect(spawn.mob_type_id).toBe("training_dummy");
    }
  });

  test("keeps the rift's arch clear and every brazier on the floor", () => {
    for (const [col, row] of exitGateRoomTiles(layout.exit)) {
      expect(isDungeonWallTile(layout, col, row)).toBe(false);
      expect(blockedTiles().has(`${col},${row}`)).toBe(false);
    }
    for (const [col, row] of layout.braziers) {
      // Campfires are laid at the floor's level, so never on a ledge
      expect(levelAt(col, row)).toBe(0);
    }
  });

  test("puts every area and feature block on the floor", () => {
    for (const area_id of tutorialAreaIds) {
      for (const [col, row] of areaTiles(area_id)) {
        expect(isDungeonWallTile(layout, col, row)).toBe(false);
        expect(tutorialAreaAt(layout, col, row)).toBe(area_id);
      }
    }
    for (const block of layout.features?.blocks ?? []) {
      expect(isDungeonWallTile(layout, block.tile[0], block.tile[1])).toBe(false);
    }
  });

  test("is walked one way: glade, path, ledges, armoury, yard, rift — and never back", () => {
    const fromEntry = reachableFrom(layout.entry);
    for (const area_id of tutorialAreaIds) {
      expect(areaTiles(area_id).some(([c, r]) => fromEntry.has(`${c},${r}`))).toBe(true);
    }
    for (const spawn of layout.monsters) {
      expect(fromEntry.has(`${spawn.tile[0]},${spawn.tile[1]}`)).toBe(true);
    }
    expect(fromEntry.has(`${layout.exit[0]},${layout.exit[1]}`)).toBe(true);
    // Each area is the only way on: avoiding it leaves the rest out of reach
    const glade_exit = keysOf(areaTiles("glade_exit"));
    expect(reachableFrom(layout.entry, glade_exit).has("30,5")).toBe(false);
    const ledge_top = keysOf(areaTiles("ledge_top"));
    const aroundTheLedges = reachableFrom(layout.entry, ledge_top);
    for (const [col, row] of areaTiles("armoury")) {
      expect(aroundTheLedges.has(`${col},${row}`)).toBe(false);
    }
    const armoury = keysOf(areaTiles("armoury"));
    const pastTheArmoury = reachableFrom([[35, 2]], armoury);
    for (const spawn of layout.monsters) {
      expect(pastTheArmoury.has(`${spawn.tile[0]},${spawn.tile[1]}`)).toBe(false);
    }
    // ...and the ledges drop back down on their far side, with no way up
    const fromBeyond = reachableFrom([[35, 2]]);
    for (const [col, row] of [...areaTiles("ledge_top"), ...areaTiles("glade_exit"), ...layout.entry]) {
      expect(fromBeyond.has(`${col},${row}`)).toBe(false);
    }
  });

  test("asks for a jump: the ledges rise a block at a time, two blocks in all", () => {
    expect(levelAt(23, 5)).toBe(0);
    expect(levelAt(24, 5)).toBe(1);
    expect(levelAt(28, 5)).toBe(2);
    expect(levelAt(34, 5)).toBe(0);
    // Too high to climb out over the walls from the top ledge
    expect(TUTORIAL_WALL_HEIGHT - 2).toBeGreaterThan(1);
  });

  test("throws on a broken map", () => {
    const good = [...TUTORIAL_MAP];
    const withRow = (index: number, row: string) => good.map((line, i) => (i === index ? row : line));
    expect(() => parseTutorialMap(withRow(3, good[3]!.slice(1)), TUTORIAL_AREAS)).toThrow(/wide/);
    expect(() => parseTutorialMap(withRow(0, "." + good[0]!.slice(1)), TUTORIAL_AREAS)).toThrow(/open/);
    expect(() => parseTutorialMap(withRow(3, good[3]!.replace(".", "?")), TUTORIAL_AREAS)).toThrow(/Unknown/);
    expect(() => parseTutorialMap(good.map((line) => line.replaceAll("S", ".")), TUTORIAL_AREAS)).toThrow(/entry/);
    expect(() => parseTutorialMap(withRow(27, good[27]!.replace("....", "E...")), TUTORIAL_AREAS)).toThrow(/exactly one exit/);
    expect(() =>
      parseTutorialMap(good, { ...TUTORIAL_AREAS, armoury: { col: 0, row: 14, width: 3, depth: 1 } }),
    ).toThrow(/wall/);
  });
});

describe("the tutorial's steps", () => {
  test("run walk, jump, arm, fight, rift — every id once, the rift last", () => {
    expect(TUTORIAL_STEPS.map((step) => step.step_id)).toEqual([...tutorialStepIds]);
    expect(FIRST_TUTORIAL_STEP_ID).toBe("walk");
    expect(TUTORIAL_STEPS.at(-1)!.goal.kind).toBe("rift");
    expect(TUTORIAL_STEPS.filter((step) => step.goal.kind === "rift")).toHaveLength(1);
    expect(nextTutorialStepId("rift")).toBeNull();
    expect(nextTutorialStepId("walk")).toBe("jump");
  });

  test("send each reach step to its own area, in the course's order", () => {
    const areas = TUTORIAL_STEPS.flatMap((step) => (step.goal.kind === "reach" ? [step.goal.area] : []));
    expect(areas).toEqual(["glade_exit", "ledge_top", "armoury"]);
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

  test("hand out real items, and ask for a mob that is there to be fought", () => {
    for (const step of TUTORIAL_STEPS) {
      for (const grant of step.grants ?? []) {
        expect(getItemTypeDefinition(grant.item_type_id).item_type_id).toBe(grant.item_type_id);
        expect(grant.quantity).toBeGreaterThan(0);
      }
      if (step.goal.kind === "defeat") {
        const goal = step.goal;
        expect(layout.monsters.filter((spawn) => spawn.mob_type_id === goal.mob_type_id).length).toBeGreaterThan(0);
      }
    }
    expect(getTutorialStepDefinition("arm").grants?.map((grant) => grant.item_type_id)).toContain("iron_sword");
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

  function blocksOfVale(): WorldBlockDefinition[] {
    const blocks: WorldBlockDefinition[] = [];
    for (let chunk_x = -1; chunk_x <= Math.ceil(layout.width / chunk_size); chunk_x++) {
      for (let chunk_y = -1; chunk_y <= Math.ceil(layout.depth / chunk_size); chunk_y++) {
        const coords = new ChunkCoordinates({ chunk_x, chunk_y, chunk_size });
        expect(generator.generateChunkTerrain(coords, context).length).toBeGreaterThan(0);
        blocks.push(...(generator.generateChunkBlocks?.(coords, context) ?? []));
      }
    }
    return blocks;
  }

  test("builds the walls tall in mossy stone, and lays the map's features", () => {
    const blocks = blocksOfVale();
    const at = new Map(blocks.map((block) => [block.position.join(","), block.block_type]));
    // A wall tile is a column the walls' height
    for (let up = 0; up < TUTORIAL_WALL_HEIGHT; up++) {
      expect(at.get(`0,${up},0`)).toBe("MOSSY_STONE");
    }
    expect(at.get(`0,${TUTORIAL_WALL_HEIGHT},0`)).toBeUndefined();
    // Nothing stands on the open floor
    expect(at.get("5,0,5")).toBeUndefined();
    // The braziers, the fence and the workbench
    expect(at.get("1,0,1")).toBe("CAMPFIRE");
    expect(at.get("2,0,13")).toBe("OAK_FENCE");
    expect(at.get("31,0,17")).toBe("WORKBENCH");
    expect(at.get("33,0,17")).toBe("ALCHEMY_TABLE");
    // The ledges: a grass block, then earth under a grass block
    expect(at.get("24,0,5")).toBe("GRASS_BLOCK");
    expect(at.get("24,1,5")).toBeUndefined();
    expect(at.get("28,0,5")).toBe("DIRT");
    expect(at.get("28,1,5")).toBe("GRASS_BLOCK");
    // A tree in the glade: a trunk under leaves
    expect(at.get("10,0,2")).toBe("WOOD_LOG");
    expect(at.get("10,3,2")).toBe("LEAVES");
    // No two blocks in one cell
    expect(new Set(blocks.map((block) => block.position.join(","))).size).toBe(blocks.length);
  });

  test("is the same vale whatever the seed", () => {
    const coords = new ChunkCoordinates({ chunk_x: 2, chunk_y: 0, chunk_size });
    const strip = (terrains: ReturnType<typeof generator.generateChunkTerrain>) =>
      terrains.map(({ id: _id, ...rest }) => rest);
    expect(strip(generator.generateChunkTerrain(coords, { ...context, seed: 1 }))).toEqual(
      strip(generator.generateChunkTerrain(coords, { ...context, seed: 99 })),
    );
  });
});
