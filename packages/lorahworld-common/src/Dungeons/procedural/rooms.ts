// rooms.ts
//
// The rooms-and-corridors half of a procedural dungeon: scatter rooms over
// a walled map without letting them touch, then join them into one network
// with L-shaped corridors (each room to its nearest already-joined room,
// growing a tree from the first). Pure, driven by an injected random stream.

import { integerInRange, type TSeededRandom } from "@/Terrain/ChunkTerrainGenerator/seeded-random";
import type { DungeonTile } from "../DungeonLayout";

/** A room's inside: `width` × `depth` floor tiles from (col, row). */
export interface IDungeonRoom {
  readonly col: number;
  readonly row: number;
  readonly width: number;
  readonly depth: number;
}

/** A walled map being carved: 1 wall, 0 floor. */
export interface ICarvingGrid {
  readonly width: number;
  readonly depth: number;
  readonly walls: Uint8Array;
}

/** Wall tiles kept between two rooms (so they never merge into one). */
const ROOM_SPACING = 2 as const satisfies number;
/** How many placements are tried per room wanted. */
const ROOM_PLACEMENT_ATTEMPTS_PER_ROOM = 40 as const satisfies number;

export function roomCentre(room: IDungeonRoom): DungeonTile {
  return [
    room.col + Math.floor(room.width / 2),
    room.row + Math.floor(room.depth / 2),
  ];
}

/** Every tile inside a room, row by row. */
export function roomTiles(room: IDungeonRoom): DungeonTile[] {
  const tiles: DungeonTile[] = [];
  for (let row = room.row; row < room.row + room.depth; row++) {
    for (let col = room.col; col < room.col + room.width; col++) {
      tiles.push([col, row]);
    }
  }
  return tiles;
}

function roomsCrowd(a: IDungeonRoom, b: IDungeonRoom): boolean {
  return (
    a.col - ROOM_SPACING < b.col + b.width &&
    b.col - ROOM_SPACING < a.col + a.width &&
    a.row - ROOM_SPACING < b.row + b.depth &&
    b.row - ROOM_SPACING < a.row + a.depth
  );
}

/** An odd size in the range, so every room has a centre tile. */
function oddSize(range: readonly [number, number], roll: number): number {
  const size: number = integerInRange(range, roll);
  return size % 2 === 1 ? size : Math.max(range[0], size - 1);
}

/**
 * Scatter up to `count` rooms over the grid, inside its one-tile wall rim
 * and never crowding one another. May place fewer when the map fills up.
 */
export function placeRooms(
  grid: Pick<ICarvingGrid, "width" | "depth">,
  count: number,
  room_size: readonly [number, number],
  random: TSeededRandom,
): IDungeonRoom[] {
  const rooms: IDungeonRoom[] = [];
  const attempts: number = count * ROOM_PLACEMENT_ATTEMPTS_PER_ROOM;
  for (let attempt = 0; attempt < attempts && rooms.length < count; attempt++) {
    const width: number = oddSize(room_size, random());
    const depth: number = oddSize(room_size, random());
    const maxCol: number = grid.width - 1 - width;
    const maxRow: number = grid.depth - 1 - depth;
    if (maxCol < 1 || maxRow < 1) {
      continue;
    }
    const room: IDungeonRoom = {
      col: integerInRange([1, maxCol], random()),
      row: integerInRange([1, maxRow], random()),
      width,
      depth,
    };
    if (rooms.every((other) => !roomsCrowd(room, other))) {
      rooms.push(room);
    }
  }
  return rooms;
}

function carveTile(grid: ICarvingGrid, col: number, row: number): void {
  if (col >= 1 && row >= 1 && col < grid.width - 1 && row < grid.depth - 1) {
    grid.walls[row * grid.width + col] = 0;
  }
}

export function carveRoom(grid: ICarvingGrid, room: IDungeonRoom): void {
  for (const [col, row] of roomTiles(room)) {
    carveTile(grid, col, row);
  }
}

/** Carve a straight run `corridor_width` wide between two tiles on a line. */
function carveRun(
  grid: ICarvingGrid,
  from: DungeonTile,
  to: DungeonTile,
  corridor_width: number,
): void {
  const half: number = Math.floor(corridor_width / 2);
  const [minCol, maxCol] = [Math.min(from[0], to[0]), Math.max(from[0], to[0])];
  const [minRow, maxRow] = [Math.min(from[1], to[1]), Math.max(from[1], to[1])];
  const horizontal: boolean = from[1] === to[1];
  for (let col = minCol - (horizontal ? 0 : half); col <= maxCol + (horizontal ? 0 : half); col++) {
    for (let row = minRow - (horizontal ? half : 0); row <= maxRow + (horizontal ? half : 0); row++) {
      carveTile(grid, col, row);
    }
  }
}

/** An L-shaped corridor between two room centres, elbow chosen at random. */
export function carveCorridor(
  grid: ICarvingGrid,
  from: DungeonTile,
  to: DungeonTile,
  corridor_width: number,
  random: TSeededRandom,
): void {
  const elbow: DungeonTile =
    random() < 0.5 ? [to[0], from[1]] : [from[0], to[1]];
  carveRun(grid, from, elbow, corridor_width);
  carveRun(grid, elbow, to, corridor_width);
}

function squaredDistance(a: DungeonTile, b: DungeonTile): number {
  return (a[0] - b[0]) ** 2 + (a[1] - b[1]) ** 2;
}

/**
 * Join every room into one network: starting from the first, repeatedly
 * connect the unjoined room nearest any joined one (by centre) to it.
 */
export function connectRooms(
  grid: ICarvingGrid,
  rooms: readonly IDungeonRoom[],
  corridor_width: number,
  random: TSeededRandom,
): void {
  const joined: IDungeonRoom[] = rooms.slice(0, 1);
  const pending: IDungeonRoom[] = rooms.slice(1);
  while (pending.length > 0) {
    let bestIndex = 0;
    let bestTarget: IDungeonRoom = joined[0]!;
    let bestDistance = Number.POSITIVE_INFINITY;
    for (let index = 0; index < pending.length; index++) {
      for (const target of joined) {
        const distance: number = squaredDistance(
          roomCentre(pending[index]!),
          roomCentre(target),
        );
        if (distance < bestDistance) {
          bestIndex = index;
          bestTarget = target;
          bestDistance = distance;
        }
      }
    }
    const room: IDungeonRoom = pending.splice(bestIndex, 1)[0]!;
    carveCorridor(grid, roomCentre(room), roomCentre(bestTarget), corridor_width, random);
    joined.push(room);
  }
}
