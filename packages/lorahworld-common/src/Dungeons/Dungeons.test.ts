import { describe, expect, test } from "bun:test";
import { z } from "zod";
import {
  dungeonTypeIds,
  getDungeonTypeDefinition,
  listDungeonTypeDefinitions,
  findDungeonTypeByTerrainGenerator,
  parseDungeonMap,
  resolveDungeonLayout,
  generateProceduralDungeonLayout,
  hasRoomForExitGate,
  isDungeonWallTile,
  walkDistancesFrom,
  countDungeonFloorTiles,
  createDungeonWorldId,
  DUNGEON_WORLD_ID_PREFIX,
  OLD_CRYPT,
  CATACOMBS,
  GOLEM_FORGE,
  dungeonObjectiveTargets,
  getDungeonObjectiveDefinition,
  isDungeonObjectiveMet,
  listDungeonObjectiveDefinitions,
  nameDungeonTargets,
  type DungeonTile,
  type IDungeonLayout,
  type IFixedDungeonLayoutSpec,
} from "@/Dungeons";
import {
  isKnownTerrainGeneratorId,
  listTerrainGenerators,
  resolveTerrainGenerator,
} from "@/Terrain/ChunkTerrainGenerator";
import { createTerrainGeneratorIdSchema } from "@/Terrain/TerrainGeneratorId";
import { CREATED_WORLD_ID_PATTERN } from "@/SocketEvents/CreateWorldRequest";
import { MAX_WORLD_ID_LENGTH, MAX_WORLD_NAME_LENGTH } from "@/WorldDefinition";
import { getMobTypeDefinition } from "@/Combat/MobType";

const SEEDS = [0, 1, 2, 3, 7, 42, 1234, 99_999, 0xdeadbeef, 2 ** 31 + 5];

/** Every layout the registry can produce, for the seeds above. */
function everyLayout(): { name: string; layout: IDungeonLayout }[] {
  return listDungeonTypeDefinitions().flatMap((definition) =>
    definition.layout.kind === "fixed"
      ? [{ name: definition.dungeon_type_id, layout: resolveDungeonLayout(definition.dungeon_type_id, 0) }]
      : SEEDS.map((seed) => ({
          name: `${definition.dungeon_type_id}@${seed}`,
          layout: resolveDungeonLayout(definition.dungeon_type_id, seed),
        })),
  );
}

const key = (tile: DungeonTile): string => `${tile[0]},${tile[1]}`;

describe("the dungeon registry", () => {
  test("every id has a definition, in registry order", () => {
    expect(listDungeonTypeDefinitions().map((definition) => definition.dungeon_type_id)).toEqual([
      ...dungeonTypeIds,
    ]);
    for (const id of dungeonTypeIds) {
      expect(getDungeonTypeDefinition(id).dungeon_type_id).toBe(id);
    }
  });

  test("each dungeon's generator is registered, resolvable and unlisted", () => {
    const schema = createTerrainGeneratorIdSchema(z);
    const listed = new Set(listTerrainGenerators().map((generator) => generator.id));
    for (const definition of listDungeonTypeDefinitions()) {
      expect(schema.safeParse(definition.terrain_generator_id).success).toBe(true);
      expect(isKnownTerrainGeneratorId(definition.terrain_generator_id)).toBe(true);
      expect(resolveTerrainGenerator(definition.terrain_generator_id).id).toBe(
        definition.terrain_generator_id,
      );
      expect(listed.has(definition.terrain_generator_id)).toBe(false);
      expect(findDungeonTypeByTerrainGenerator(definition.terrain_generator_id)).toBe(definition);
    }
    expect(findDungeonTypeByTerrainGenerator("biome_v1")).toBeNull();
  });

  test("names fit a world name with room for a suffix, and every rift has a chance", () => {
    for (const definition of listDungeonTypeDefinitions()) {
      expect(definition.display_name.length + 7).toBeLessThanOrEqual(MAX_WORLD_NAME_LENGTH);
      expect(definition.portal_weight).toBeGreaterThan(0);
      expect(definition.wall_height).toBeGreaterThanOrEqual(3);
    }
  });

  test("every monster a dungeon holds is a hostile mob", () => {
    for (const { layout } of everyLayout()) {
      for (const { mob_type_id } of layout.monsters) {
        expect(getMobTypeDefinition(mob_type_id).temperament).toBe("hostile");
      }
    }
  });
});

describe("dungeon layouts", () => {
  test("are walled all round, with every floor tile reachable from the entry", () => {
    for (const { name, layout } of everyLayout()) {
      for (let col = 0; col < layout.width; col++) {
        expect(isDungeonWallTile(layout, col, 0)).toBe(true);
        expect(isDungeonWallTile(layout, col, layout.depth - 1)).toBe(true);
      }
      for (let row = 0; row < layout.depth; row++) {
        expect(isDungeonWallTile(layout, 0, row)).toBe(true);
        expect(isDungeonWallTile(layout, layout.width - 1, row)).toBe(true);
      }
      const distances = walkDistancesFrom(layout, layout.entry[0]!);
      let unreachable = 0;
      layout.walls.forEach((wall, index) => {
        if (wall === 0 && distances[index] === -1) unreachable += 1;
      });
      expect({ name, unreachable }).toEqual({ name, unreachable: 0 });
      expect(countDungeonFloorTiles(layout)).toBeGreaterThan(50);
    }
  });

  test("put everything on floor, nothing on top of anything else, and leave the exit room for its arch", () => {
    for (const { name, layout } of everyLayout()) {
      const floor = (tile: DungeonTile): boolean => !isDungeonWallTile(layout, tile[0], tile[1]);
      expect(layout.entry.length).toBeGreaterThan(0);
      expect(layout.entry.every(floor)).toBe(true);
      expect(hasRoomForExitGate((c, r) => isDungeonWallTile(layout, c, r), layout.exit)).toBe(true);
      const gateTiles = new Set([-1, 0, 1].map((dc) => key([layout.exit[0] + dc, layout.exit[1]])));
      const taken = new Set<string>();
      for (const tile of [...layout.monsters.map((monster) => monster.tile), ...layout.braziers]) {
        expect({ name, tile, floor: floor(tile) }).toEqual({ name, tile, floor: true });
        expect(taken.has(key(tile))).toBe(false);
        expect(gateTiles.has(key(tile))).toBe(false);
        taken.add(key(tile));
      }
      const entry = new Set(layout.entry.map(key));
      expect(layout.monsters.some(({ tile }) => entry.has(key(tile)))).toBe(false);
    }
  });

  test("number their roster in order, and hold a fair fight", () => {
    for (const { layout } of everyLayout()) {
      expect(layout.monsters.map((monster) => monster.spawn_id)).toEqual(
        layout.monsters.map((_, index) => index),
      );
      expect(layout.monsters.length).toBeGreaterThanOrEqual(5);
    }
  });

  test("a rolled dungeon is the same for a seed and differs between seeds, and always has its boss", () => {
    const spec = CATACOMBS.layout;
    if (spec.kind !== "procedural") throw new Error("expected a procedural dungeon");
    const a = generateProceduralDungeonLayout(spec, 1234);
    const b = generateProceduralDungeonLayout(spec, 1234);
    const c = generateProceduralDungeonLayout(spec, 4321);
    expect(a.walls).toEqual(b.walls);
    expect(a.monsters).toEqual(b.monsters);
    expect(a.walls).not.toEqual(c.walls);
    for (const seed of SEEDS) {
      const layout = generateProceduralDungeonLayout(spec, seed);
      expect(layout.width).toBe(spec.width);
      expect(layout.depth).toBe(spec.depth);
      expect(layout.monsters.filter((monster) => monster.mob_type_id === spec.boss)).toHaveLength(1);
    }
  });

  test("the Old Crypt's map is the hand-drawn one, whatever the seed", () => {
    const layout = resolveDungeonLayout("old_crypt", 1);
    expect(resolveDungeonLayout("old_crypt", 999)).toBe(layout);
    const spec = OLD_CRYPT.layout as IFixedDungeonLayoutSpec;
    expect(layout.width).toBe(spec.rows[0]!.length);
    expect(layout.depth).toBe(spec.rows.length);
    expect(layout.monsters.filter((monster) => monster.mob_type_id === "evil_wizard")).toHaveLength(1);
  });
});

describe("dungeon objectives", () => {
  test("every dungeon sets one, and a dungeon that asks for its bosses always has one to slay", () => {
    const objectives = new Set(listDungeonObjectiveDefinitions().map((objective) => objective.objective_id));
    for (const definition of listDungeonTypeDefinitions()) {
      expect(objectives.has(definition.objective)).toBe(true);
    }
    for (const { name, layout } of everyLayout()) {
      const definition = getDungeonTypeDefinition(name.split("@")[0] as Parameters<typeof getDungeonTypeDefinition>[0]);
      const targets = dungeonObjectiveTargets(definition.objective, layout);
      expect({ name, targets: targets.length > 0 }).toEqual({ name, targets: true });
    }
  });

  test("slaying every monster is met by the whole roster; slaying the bosses by the bosses alone", () => {
    const layout = resolveDungeonLayout("golem_forge", 0);
    const all = layout.monsters.map((monster) => monster.spawn_id);
    const bosses = layout.monsters.filter((monster) => monster.boss).map((monster) => monster.spawn_id);
    expect(bosses).toHaveLength(1);
    expect(isDungeonObjectiveMet("slay_all", layout, all.slice(1))).toBe(false);
    expect(isDungeonObjectiveMet("slay_all", layout, all)).toBe(true);
    expect(isDungeonObjectiveMet("slay_bosses", layout, all.filter((id) => !bosses.includes(id)))).toBe(false);
    expect(isDungeonObjectiveMet("slay_bosses", layout, bosses)).toBe(true);
    expect(GOLEM_FORGE.objective).toBe("slay_all");
  });

  test("word their goals and their ends", () => {
    expect(getDungeonObjectiveDefinition("slay_all").describeGoal(["slime", "imp"])).toBe(
      "Slay the 2 monsters lurking here to open the way out.",
    );
    expect(getDungeonObjectiveDefinition("slay_bosses").describeGoal(["demon_king"])).toBe(
      "Slay the Demon King to open the way out.",
    );
    expect(nameDungeonTargets(["stone_golem", "wraith", "stone_golem"])).toBe("the 2 Stone Golems and the Wraith");
    expect(getDungeonObjectiveDefinition("slay_all").describeCompletion("The Old Crypt", [])).toBe(
      "The Old Crypt is cleared! A rift back to the surface has opened.",
    );
  });

  test("the procedural dungeons' bosses and the hand-drawn ones' boss letters are marked", () => {
    const catacombs = resolveDungeonLayout("catacombs", 3);
    expect(catacombs.monsters.filter((monster) => monster.boss).map((monster) => monster.mob_type_id)).toEqual([
      "evil_wizard",
    ]);
    const crypt = resolveDungeonLayout("old_crypt", 0);
    expect(crypt.monsters.filter((monster) => monster.boss).map((monster) => monster.mob_type_id)).toEqual([
      "evil_wizard",
    ]);
  });
});

describe("parseDungeonMap", () => {
  const legend = { g: "goblin" } as const;
  const valid = ["#######", "#S....#", "#.....#", "#..E.g#", "#.....#", "#######"];

  test("reads walls, the entry, the exit and the monsters", () => {
    const layout = parseDungeonMap({ kind: "fixed", rows: valid, monsters: legend });
    expect(layout.entry).toEqual([[1, 1]]);
    expect(layout.exit).toEqual([3, 3]);
    expect(layout.monsters).toEqual([{ spawn_id: 0, mob_type_id: "goblin", tile: [5, 3], boss: false }]);
  });

  test("marks the monsters on its boss letters as bosses", () => {
    const layout = parseDungeonMap({ kind: "fixed", rows: valid, monsters: legend, bosses: ["g"] });
    expect(layout.monsters.map((monster) => monster.boss)).toEqual([true]);
    expect(() =>
      parseDungeonMap({ kind: "fixed", rows: valid, monsters: legend, bosses: ["w"] }),
    ).toThrow();
  });

  test("refuses broken maps", () => {
    const parse = (rows: string[]) => () =>
      parseDungeonMap({ kind: "fixed", rows, monsters: legend });
    expect(parse(["#####", "#S..#", "#..E", "#####"])).toThrow(); // ragged
    expect(parse(["#####", "S...#", "#.E.#", "#...#", "#####"])).toThrow(); // leaks
    expect(parse(["#####", "#...#", "#.E.#", "#...#", "#####"])).toThrow(); // no entry
    expect(parse(["#####", "#S..#", "#...#", "#...#", "#####"])).toThrow(); // no exit
    expect(parse(["#####", "#S.E#", "#...#", "#...#", "#####"])).toThrow(); // no room for the arch
    expect(parse(["#######", "#S....#", "#.....#", "#..E.x#", "#.....#", "#######"])).toThrow(); // unknown letter
  });
});

describe("dungeon world ids", () => {
  test("are prefixed, fit a world id and only use the characters created world ids may", () => {
    const seen = new Set<string>();
    for (let i = 0; i < 50; i++) {
      const id = createDungeonWorldId();
      expect(id.startsWith(DUNGEON_WORLD_ID_PREFIX)).toBe(true);
      expect(id.length).toBeLessThanOrEqual(MAX_WORLD_ID_LENGTH);
      expect(CREATED_WORLD_ID_PATTERN.test(id)).toBe(true);
      seen.add(id);
    }
    expect(seen.size).toBe(50);
  });
});
