// castle-furniture.ts
//
// What an abandoned castle's garrison left behind: the treasure chest at
// the head of the great hall (where the Demon King's castle has its
// throne), storeroom chests in the corners of the hall and the courtyards,
// and a flight of stairs up the inside of the curtain wall to its walk.
// Laid before the floor and the walls, so the paving under them is whole
// and no rubble falls on them.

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
import type { LootTableId } from "../loot/LootTable";
import { rollLootContents } from "../loot/roll-loot";
import { tileKey, type ICastleBuild } from "./CastleBuild";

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

/** The treasure chest before the keep's north wall, and the storeroom chests in the corners. */
function placeChests(build: ICastleBuild, random: TSeededRandom): void {
  const { plan } = build.layout;
  placeChest(build, plan.throne, "south", build.spec.treasure_loot);
  const candidates: DungeonTile[] = [
    ...corners(plan.throne_room),
    ...plan.wards.flatMap((ward) => corners(ward.rect)),
  ].filter(([col, row]) => !build.isWall(col, row) && !build.taken.has(tileKey(col, row)));
  let wanted: number = integerInRange(build.spec.storeroom_chests, random());
  while (wanted > 0 && candidates.length > 0) {
    const [tile] = candidates.splice(Math.floor(random() * candidates.length), 1);
    const [col] = tile!;
    // Back to the wall, facing into the castle
    const facing: BlockFacing = col < plan.gate_col ? "east" : col > plan.gate_col ? "west" : "south";
    placeChest(build, tile!, facing, build.spec.storeroom_loot);
    wanted -= 1;
  }
}

/**
 * Where a flight of `flight` stairs fits along one inner face of the
 * curtain wall in a courtyard: its foot's row (the southernmost step), or
 * null. Every step needs a floor tile against the wall, and the tile south
 * of the foot stays clear to walk up to it.
 */
function findFlight(
  build: ICastleBuild,
  ward: ITileRect,
  col: number,
  wall_col: number,
  flight: number,
): number | null {
  const free = (row: number): boolean =>
    !build.isWall(col, row) && build.isWall(wall_col, row) && !build.taken.has(tileKey(col, row));
  for (let foot = ward.row + ward.depth - 2; foot - flight + 1 >= ward.row; foot--) {
    const rows: number[] = Array.from({ length: flight }, (_, step) => foot - step);
    if (rows.every(free) && !build.isWall(col, foot + 1)) {
      return foot;
    }
  }
  return null;
}

/**
 * Stairs up the inner face of the curtain wall, in the first courtyard
 * (going inward) with room for them, along its west or east side: a step
 * per course, climbing north, each on a stack of stone bricks, the last
 * level with the wall walk.
 */
function placeWallWalkStairs(build: ICastleBuild, random: TSeededRandom): void {
  const { plan } = build.layout;
  const flight: number = build.spec.wall_height;
  const west_col: number = plan.interior.col;
  const east_col: number = plan.interior.col + plan.interior.width - 1;
  const sides: [number, number][] = [
    [west_col, west_col - 1],
    [east_col, east_col + 1],
  ];
  if (random() < 0.5) {
    sides.reverse();
  }
  for (const { rect: ward } of plan.wards) {
    for (const [col, wall_col] of sides) {
      const foot: number | null = findFlight(build, ward, col, wall_col, flight);
      if (foot === null) {
        continue;
      }
      for (let step = 0; step < flight; step++) {
        const row: number = foot - step;
        build.taken.add(tileKey(col, row));
        const top: number = build.site.floor_y + 1 + step;
        for (let y = build.site.floor_y + 1; y < top; y++) {
          build.emit({ col, row, y, block_type: "STONE_BRICKS" });
        }
        build.emit({ col, row, y: top, block_type: "STONE_STAIRS", facing: "south" });
      }
      // Keep the foot of the flight clear to walk up to
      build.taken.add(tileKey(col, foot + 1));
      return;
    }
  }
}

export function furnishAbandonedCastle(build: ICastleBuild): void {
  const random: TSeededRandom = createSeededRandom(
    hashLatticeSeed(build.site.seed, 2, FURNITURE_SALT),
  );
  placeChests(build, random);
  placeWallWalkStairs(build, random);
}
