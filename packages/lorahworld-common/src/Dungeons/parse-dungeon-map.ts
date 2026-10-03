// parse-dungeon-map.ts
//
// Turns a hand-drawn dungeon map (rows of characters) into a layout. Pure,
// and strict: a map that is not rectangular, leaks (an open edge), has no
// entry, no exit or no room round the exit rift's arch throws, so a broken
// map fails its registry test rather than a dungeon.

import type { IFixedDungeonLayoutSpec } from "./DungeonType";
import {
  dungeonGateApproaches,
  dungeonGateFootprint,
  type DungeonGateAxis,
  type IDungeonGatePlan,
} from "./dungeon-gate";
import type {
  DungeonTile,
  IDungeonLayout,
  IDungeonMonsterSpawn,
} from "./DungeonLayout";

/** The map characters every hand-drawn dungeon shares. */
export const FIXED_DUNGEON_MAP_LEGEND = {
  wall: "#",
  floor: ".",
  /** Floor where adventurers arrive (and respawn). */
  entry: "S",
  /** Floor where the exit rift opens, once the dungeon is cleared. */
  exit: "E",
  /** Floor with a brazier burning on it. */
  brazier: "c",
} as const;

const SHARED_CHARACTERS: ReadonlySet<string> = new Set(
  Object.values(FIXED_DUNGEON_MAP_LEGEND),
);

/** The way a dungeon's exit rift's arch spans (see `dungeonExitGatePlan`). */
export const DUNGEON_EXIT_GATE_AXIS = "x" as const satisfies DungeonGateAxis;

/**
 * The tiles round `tile` the exit rift's arch needs, were it to open there:
 * the ground it stands on and the steps in and out of its rift.
 */
export function exitGateRoomTiles(tile: DungeonTile): DungeonTile[] {
  // Tiles and cells line up one to one, so a plan on the tile's own
  // coordinates lays its columns out as tiles
  const plan: IDungeonGatePlan = {
    anchor: [tile[0], 0, tile[1]],
    axis: DUNGEON_EXIT_GATE_AXIS,
  };
  return [...dungeonGateFootprint(plan), ...dungeonGateApproaches(plan)];
}

/** Whether every tile the exit rift's arch needs round `tile` is floor. */
export function hasRoomForExitGate(
  isWall: (col: number, row: number) => boolean,
  tile: DungeonTile,
): boolean {
  return exitGateRoomTiles(tile).every(([col, row]) => !isWall(col, row));
}

export function parseDungeonMap(spec: IFixedDungeonLayoutSpec): IDungeonLayout {
  const rows: readonly string[] = spec.rows;
  const depth: number = rows.length;
  const width: number = rows[0]?.length ?? 0;
  if (depth < 3 || width < 3) {
    throw new Error("A dungeon map needs at least 3×3 tiles");
  }
  for (const letter of Object.keys(spec.monsters)) {
    if (letter.length !== 1 || SHARED_CHARACTERS.has(letter)) {
      throw new Error(`Invalid monster letter '${letter}' in a dungeon map legend`);
    }
  }
  const bosses: ReadonlySet<string> = new Set(spec.bosses ?? []);
  for (const letter of bosses) {
    if (!spec.monsters[letter]) {
      throw new Error(`Boss letter '${letter}' is not one of the map's monsters`);
    }
  }
  const walls = new Uint8Array(width * depth);
  const entry: DungeonTile[] = [];
  const exits: DungeonTile[] = [];
  const monsters: IDungeonMonsterSpawn[] = [];
  const braziers: DungeonTile[] = [];
  rows.forEach((line, row) => {
    if (line.length !== width) {
      throw new Error(
        `Dungeon map row ${row} is ${line.length} tiles wide; expected ${width}`,
      );
    }
    for (let col = 0; col < width; col++) {
      const character: string = line[col]!;
      const tile: DungeonTile = [col, row];
      const onEdge: boolean =
        row === 0 || col === 0 || row === depth - 1 || col === width - 1;
      if (character === FIXED_DUNGEON_MAP_LEGEND.wall) {
        walls[row * width + col] = 1;
        continue;
      }
      if (onEdge) {
        throw new Error(`Dungeon map leaks at tile (${col}, ${row}): its edge must be wall`);
      }
      if (character === FIXED_DUNGEON_MAP_LEGEND.entry) {
        entry.push(tile);
      } else if (character === FIXED_DUNGEON_MAP_LEGEND.exit) {
        exits.push(tile);
      } else if (character === FIXED_DUNGEON_MAP_LEGEND.brazier) {
        braziers.push(tile);
      } else if (character !== FIXED_DUNGEON_MAP_LEGEND.floor) {
        const mob_type_id = spec.monsters[character];
        if (!mob_type_id) {
          throw new Error(`Unknown dungeon map character '${character}' at (${col}, ${row})`);
        }
        monsters.push({
          spawn_id: monsters.length,
          mob_type_id,
          tile,
          boss: bosses.has(character),
        });
      }
    }
  });
  const exit: DungeonTile | undefined = exits[0];
  if (exits.length !== 1 || !exit) {
    throw new Error(`A dungeon map needs exactly one exit; found ${exits.length}`);
  }
  if (entry.length === 0) {
    throw new Error("A dungeon map needs at least one entry tile");
  }
  const isWall = (col: number, row: number): boolean =>
    col < 0 || row < 0 || col >= width || row >= depth || walls[row * width + col] === 1;
  if (!hasRoomForExitGate(isWall, exit)) {
    throw new Error("A dungeon map's exit needs clear floor for the exit rift's arch and its steps");
  }
  return { width, depth, walls, entry, exit, monsters, braziers };
}
