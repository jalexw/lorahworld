// stocking.ts
//
// The furnishing half of a procedural dungeon: monsters for every room but
// the one adventurers arrive in, the boss beside the exit rift, and braziers
// in the rooms' corners. Pure, driven by an injected random stream.

import { pickWeighted } from "@/Combat/weighted-pick";
import { integerInRange, type TSeededRandom } from "@/Terrain/ChunkTerrainGenerator/seeded-random";
import type { IProceduralDungeonLayoutSpec } from "../DungeonType";
import type { DungeonTile, IDungeonMonsterSpawn } from "../DungeonLayout";
import { exitGateRoomTiles } from "../parse-dungeon-map";
import { roomTiles, type IDungeonRoom } from "./rooms";

export interface IDungeonStocking {
  monsters: IDungeonMonsterSpawn[];
  braziers: DungeonTile[];
}

const tileKey = (tile: DungeonTile): string => `${tile[0]},${tile[1]}`;

/** The 3×3 tiles around a tile (where adventurers arrive). */
export function tilesAround(tile: DungeonTile): DungeonTile[] {
  const tiles: DungeonTile[] = [];
  for (let dr = -1; dr <= 1; dr++) {
    for (let dc = -1; dc <= 1; dc++) {
      tiles.push([tile[0] + dc, tile[1] + dr]);
    }
  }
  return tiles;
}

/** Take a random tile out of the list (null when it is empty). */
function takeRandom(tiles: DungeonTile[], random: TSeededRandom): DungeonTile | null {
  if (tiles.length === 0) {
    return null;
  }
  const [tile] = tiles.splice(Math.floor(random() * tiles.length), 1);
  return tile ?? null;
}

export function stockDungeonRooms(
  spec: IProceduralDungeonLayoutSpec,
  rooms: readonly IDungeonRoom[],
  entryRoom: IDungeonRoom,
  exitRoom: IDungeonRoom,
  exit: DungeonTile,
  random: TSeededRandom,
): IDungeonStocking {
  const taken = new Set<string>(exitGateRoomTiles(exit).map(tileKey));
  const monsters: IDungeonMonsterSpawn[] = [];
  const post = (
    mob_type_id: IDungeonMonsterSpawn["mob_type_id"],
    tile: DungeonTile,
    boss: boolean = false,
  ): void => {
    taken.add(tileKey(tile));
    monsters.push({ spawn_id: monsters.length, mob_type_id, tile, boss });
  };
  if (spec.boss) {
    // Standing guard just in front of the rift it keeps shut
    const front: DungeonTile = [exit[0], exit[1] + 2];
    const inRoom: boolean = front[1] < exitRoom.row + exitRoom.depth;
    const free: DungeonTile[] = roomTiles(exitRoom).filter((tile) => !taken.has(tileKey(tile)));
    const tile: DungeonTile | null = inRoom ? front : takeRandom(free, random);
    if (tile) {
      post(spec.boss, tile, true);
    }
  }
  for (const room of rooms) {
    if (room === entryRoom) {
      continue;
    }
    const free: DungeonTile[] = roomTiles(room).filter((tile) => !taken.has(tileKey(tile)));
    const count: number = integerInRange(spec.monsters_per_room, random());
    for (let i = 0; i < count; i++) {
      const tile: DungeonTile | null = takeRandom(free, random);
      const entry = pickWeighted(spec.roster, random);
      if (!tile || !entry) {
        break;
      }
      post(entry.mob_type_id, tile);
    }
  }
  const braziers: DungeonTile[] = [];
  for (const room of rooms) {
    const allCorners: DungeonTile[] = [
      [room.col, room.row],
      [room.col + room.width - 1, room.row],
      [room.col, room.row + room.depth - 1],
      [room.col + room.width - 1, room.row + room.depth - 1],
    ];
    const corners: DungeonTile[] = allCorners.filter((tile) => !taken.has(tileKey(tile)));
    const count: number = integerInRange(spec.braziers_per_room, random());
    for (let i = 0; i < count; i++) {
      const tile: DungeonTile | null = takeRandom(corners, random);
      if (!tile) {
        break;
      }
      taken.add(tileKey(tile));
      braziers.push(tile);
    }
  }
  return { monsters, braziers };
}
