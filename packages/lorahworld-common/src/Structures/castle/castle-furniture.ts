// castle-furniture.ts
//
// What an abandoned castle's garrison left behind: the treasure chest at
// the head of the great hall (where the Demon King's castle has its
// throne), storeroom chests in the corners of the hall and the courtyard,
// and a flight of stairs up each side of the curtain wall to its walk.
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

/**
 * Where a flight of `flight` stairs fits along one inner face of the
 * curtain wall in a courtyard: its foot's row (the southernmost step), or
 * null. Every step needs a floor tile against a plain stretch of the
 * curtain wall (not a tower: the top step comes out on the walk), the two
 * tiles south of the foot stay clear to walk up to it, and the flight never
 * leaves a pocket one tile deep at either end to snag on.
 */
function findFlight(
  build: ICastleBuild,
  ward: ITileRect,
  col: number,
  wall_col: number,
  flight: number,
): number | null {
  const against_curtain = (row: number): boolean => {
    const column = build.wallColumnAt(wall_col, row);
    return column !== undefined && wallCourses(column) === build.spec.wall_height;
  };
  const free = (row: number): boolean =>
    !build.isWall(col, row) && against_curtain(row) && !build.taken.has(tileKey(col, row));
  const open = (row: number): boolean => !build.isWall(col, row) && !build.taken.has(tileKey(col, row));
  for (let foot = ward.row + ward.depth - 3; foot - flight + 1 >= ward.row; foot--) {
    const rows: number[] = Array.from({ length: flight }, (_, step) => foot - step);
    const top: number = foot - flight + 1;
    // Room to walk up to the foot (two tiles: a one-tile pocket against a
    // wall snags anyone pressing into it), and no one-tile pocket past the
    // top step either — the flight runs right up to a wall or leaves room
    const approach: boolean = open(foot + 1) && open(foot + 2);
    const beyond: boolean = !open(top - 1) || open(top - 2);
    if (rows.every(free) && approach && beyond) {
      return foot;
    }
  }
  return null;
}

/** Lay a flight: a step per course, climbing north, each on a stack of stone bricks. */
function layFlight(build: ICastleBuild, col: number, foot: number, flight: number): void {
  for (let step = 0; step < flight; step++) {
    const row: number = foot - step;
    build.taken.add(tileKey(col, row));
    const top: number = build.site.floor_y + 1 + step;
    for (let y = build.site.floor_y + 1; y < top; y++) {
      build.emit({ col, row, y, block_type: "STONE_BRICKS" });
    }
    build.emit({ col, row, y: top, block_type: "STONE_STAIRS", facing: "south" });
  }
  // Keep the way up to the foot, and past the top, clear of chests
  for (const row of [foot + 1, foot + 2, foot - flight]) {
    build.taken.add(tileKey(col, row));
  }
}

/**
 * Stairs up the inner faces of the curtain wall, one flight along each of
 * its west and east sides (in the first courtyard, going inward, with room),
 * the last step level with the wall walk.
 */
function placeWallWalkStairs(build: ICastleBuild): void {
  const { plan } = build.layout;
  const flight: number = build.spec.wall_height;
  const west_col: number = plan.interior.col;
  const east_col: number = plan.interior.col + plan.interior.width - 1;
  for (const [col, wall_col] of [
    [west_col, west_col - 1],
    [east_col, east_col + 1],
  ] as const) {
    for (const { rect: ward } of plan.wards) {
      const foot: number | null = findFlight(build, ward, col, wall_col, flight);
      if (foot !== null) {
        layFlight(build, col, foot, flight);
        break;
      }
    }
  }
}

export function furnishAbandonedCastle(build: ICastleBuild): void {
  const random: TSeededRandom = createSeededRandom(
    hashLatticeSeed(build.site.seed, 2, FURNITURE_SALT),
  );
  placeWallWalkStairs(build);
  placeChests(build, random);
}
