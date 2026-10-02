// procedural-dungeon-layout.ts
//
// Rolls a procedural dungeon's layout from a seed: rooms scattered over the
// fixed-size map and joined by corridors (rooms.ts), the first room for the
// entry, the room deepest inside on foot for the exit rift, then monsters
// and braziers (stocking.ts). The same seed always rolls the same dungeon —
// the terrain generator and the simulation both resolve it from the
// dungeon world's id. A roll that cannot fit two rooms is rerolled from a
// salted seed, so every seed yields a dungeon.

import {
  createSeededRandom,
  hashLatticeSeed,
  integerInRange,
} from "@/Terrain/ChunkTerrainGenerator/seeded-random";
import type { IProceduralDungeonLayoutSpec } from "../DungeonType";
import type { DungeonTile, IDungeonLayout } from "../DungeonLayout";
import { hasRoomForExitGate } from "../parse-dungeon-map";
import {
  carveRoom,
  connectRooms,
  placeRooms,
  roomCentre,
  type ICarvingGrid,
  type IDungeonRoom,
} from "./rooms";
import { stockDungeonRooms, tilesAround } from "./stocking";
import { walkDistancesFrom } from "./walk-distances";

/** Salts the layout seed so it never echoes the terrain's own hashes. */
const PROCEDURAL_DUNGEON_SEED_SALT = 0x0d06e0 as const satisfies number;
/** How many rerolls a seed gets before generation gives up. */
const MAX_LAYOUT_ATTEMPTS = 16 as const satisfies number;

function tryRollLayout(
  spec: IProceduralDungeonLayoutSpec,
  seed: number,
): IDungeonLayout | null {
  const random = createSeededRandom(seed);
  const grid: ICarvingGrid = {
    width: spec.width,
    depth: spec.depth,
    walls: new Uint8Array(spec.width * spec.depth).fill(1),
  };
  const rooms: IDungeonRoom[] = placeRooms(
    grid,
    integerInRange(spec.room_count, random()),
    spec.room_size,
    random,
  );
  if (rooms.length < 2) {
    return null;
  }
  for (const room of rooms) {
    carveRoom(grid, room);
  }
  connectRooms(grid, rooms, spec.corridor_width, random);

  const entryRoom: IDungeonRoom = rooms[0]!;
  const entryCentre: DungeonTile = roomCentre(entryRoom);
  const distances: Int32Array = walkDistancesFrom(grid, entryCentre);
  let exitRoom: IDungeonRoom = rooms[1]!;
  let deepest = -1;
  for (const room of rooms.slice(1)) {
    const [col, row] = roomCentre(room);
    const steps: number = distances[row * grid.width + col] ?? -1;
    if (steps > deepest) {
      deepest = steps;
      exitRoom = room;
    }
  }
  const exit: DungeonTile = roomCentre(exitRoom);
  const isWall = (col: number, row: number): boolean =>
    col < 0 ||
    row < 0 ||
    col >= grid.width ||
    row >= grid.depth ||
    grid.walls[row * grid.width + col] === 1;
  if (deepest < 0 || !hasRoomForExitGate(isWall, exit)) {
    return null;
  }
  const entry: DungeonTile[] = tilesAround(entryCentre).filter(
    ([col, row]) => !isWall(col, row),
  );
  const { monsters, braziers } = stockDungeonRooms(
    spec,
    rooms,
    entryRoom,
    exitRoom,
    exit,
    random,
  );
  return {
    width: grid.width,
    depth: grid.depth,
    walls: grid.walls,
    entry,
    exit,
    monsters,
    braziers,
  };
}

export function generateProceduralDungeonLayout(
  spec: IProceduralDungeonLayoutSpec,
  seed: number,
): IDungeonLayout {
  for (let attempt = 0; attempt < MAX_LAYOUT_ATTEMPTS; attempt++) {
    const layout: IDungeonLayout | null = tryRollLayout(
      spec,
      hashLatticeSeed(seed, attempt, PROCEDURAL_DUNGEON_SEED_SALT),
    );
    if (layout) {
      return layout;
    }
  }
  throw new Error(
    `Could not roll a ${spec.width}×${spec.depth} dungeon from seed ${seed}`,
  );
}
