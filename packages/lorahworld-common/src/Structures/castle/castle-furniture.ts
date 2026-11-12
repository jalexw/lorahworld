// castle-furniture.ts
//
// What an abandoned castle's garrison left behind: the treasure chest at
// the head of the great hall (where the Demon King's castle has its
// throne), storeroom chests in the corners of the hall and the courtyard,
// a flight of stairs up each side of the curtain wall to its walk, and its
// arms — the suits of armour down the hall and the weapon racks in the
// courtyard (`castle-arms.ts`). Laid before the floor and the walls, so
// the paving under them is whole and no rubble falls on them.

import { CHEST_CAPACITY } from "@/Blocks/chest-block-types";
import type { BlockFacing } from "@/Blocks/block-facing";
import {
  createSeededRandom,
  hashLatticeSeed,
  integerInRange,
  type TSeededRandom,
} from "@/Terrain/ChunkTerrainGenerator/seeded-random";
import type { DungeonTile } from "@/Dungeons/DungeonLayout";
import type { ITileRect } from "@/Dungeons/castle/castle-geometry";
import {
  planWallWalkFlights,
  wallWalkFlightClearTiles,
  wallWalkFlightTiles,
  type IWallWalkFlight,
} from "@/Dungeons/castle/castle-wall-walk";
import type { LootTableId } from "../loot/LootTable";
import { rollLootContents } from "../loot/roll-loot";
import { armAbandonedCastle } from "./castle-arms";
import { tileKey, wallCourses, type ICastleBuild } from "./CastleBuild";

/** Salts a site's seed for its furnishing, apart from its layout and ruin. */
const FURNITURE_SALT = 0xf0c4_e57d as const satisfies number;

function corners(rect: ITileRect): DungeonTile[] {
  return [
    [rect.col, rect.row],
    [rect.col + rect.width - 1, rect.row],
    [rect.col, rect.row + rect.depth - 1],
    [rect.col + rect.width - 1, rect.row + rect.depth - 1],
  ];
}

function placeChest(
  build: ICastleBuild,
  [col, row]: DungeonTile,
  facing: BlockFacing,
  loot: LootTableId,
): void {
  const random: TSeededRandom = createSeededRandom(hashLatticeSeed(build.site.seed, col, row));
  build.taken.add(tileKey(col, row));
  build.emit({
    col,
    row,
    y: build.site.floor_y + 1,
    block_type: "CHEST",
    facing,
    contents: rollLootContents(loot, CHEST_CAPACITY, random),
  });
}

/** A corner tile's next two tiles towards the castle's middle, diagonally (a tower may jut into the corner). */
function inwardFrom(build: ICastleBuild, [col, row]: DungeonTile): DungeonTile[] {
  const { castle } = build.layout.plan;
  const dc: number = col < castle.col + castle.width / 2 ? 1 : -1;
  const dr: number = row < castle.row + castle.depth / 2 ? 1 : -1;
  return [0, 1, 2].map((step): DungeonTile => [col + dc * step, row + dr * step]);
}

/** The treasure chest before the keep's north wall, and the storeroom chests in the corners. */
function placeChests(build: ICastleBuild, random: TSeededRandom): void {
  const { plan } = build.layout;
  placeChest(build, plan.throne, "south", build.spec.treasure_loot);
  const free = ([col, row]: DungeonTile): boolean =>
    !build.isWall(col, row) && !build.taken.has(tileKey(col, row));
  const candidates: DungeonTile[] = [
    ...corners(plan.throne_room),
    ...plan.wards.flatMap((ward) => corners(ward.rect)),
  ].flatMap((corner) => inwardFrom(build, corner).filter(free).slice(0, 1));
  let wanted: number = integerInRange(build.spec.storeroom_chests, random());
  while (wanted > 0 && candidates.length > 0) {
    const [tile] = candidates.splice(Math.floor(random() * candidates.length), 1);
    if (!free(tile!)) {
      continue;
    }
    const [col] = tile!;
    // Back to the wall, facing into the castle
    const facing: BlockFacing = col < plan.gate_col ? "east" : col > plan.gate_col ? "west" : "south";
    placeChest(build, tile!, facing, build.spec.storeroom_loot);
    wanted -= 1;
  }
}

/** Lay a flight: a step per course, climbing north, each on a stack of stone bricks. */
function layFlight(build: ICastleBuild, flight: IWallWalkFlight): void {
  wallWalkFlightTiles(flight).forEach(([col, row], step) => {
    build.taken.add(tileKey(col, row));
    const top: number = build.site.floor_y + 1 + step;
    for (let y = build.site.floor_y + 1; y < top; y++) {
      build.emit({ col, row, y, block_type: "STONE_BRICKS" });
    }
    build.emit({ col, row, y: top, block_type: "STONE_STAIRS", facing: "south" });
  });
  // Keep the way up to the foot, and past the top, clear of chests
  for (const [col, row] of wallWalkFlightClearTiles(flight)) {
    build.taken.add(tileKey(col, row));
  }
}

/**
 * Stairs up the inner faces of the curtain wall, one flight along each of
 * its west and east sides (in the first courtyard, going inward, with room),
 * the last step level with the wall walk (`planWallWalkFlights`).
 */
function placeWallWalkStairs(build: ICastleBuild): void {
  const flights = planWallWalkFlights(
    build.layout.plan,
    {
      isWall: build.isWall,
      isPlainCurtain: (col, row): boolean => {
        const column = build.wallColumnAt(col, row);
        return column !== undefined && wallCourses(column) === build.spec.wall_height;
      },
      isTaken: (col, row): boolean => build.taken.has(tileKey(col, row)),
    },
    build.spec.wall_height,
  );
  for (const flight of flights) {
    layFlight(build, flight);
  }
}

export function furnishAbandonedCastle(build: ICastleBuild): void {
  const random: TSeededRandom = createSeededRandom(
    hashLatticeSeed(build.site.seed, 2, FURNITURE_SALT),
  );
  placeWallWalkStairs(build);
  placeChests(build, random);
  armAbandonedCastle(build, random);
}
