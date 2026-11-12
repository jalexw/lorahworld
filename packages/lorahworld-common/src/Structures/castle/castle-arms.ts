// castle-arms.ts
//
// What an abandoned castle's garrison left of its arms. In the great hall,
// suits of armour stand in line with the pillars down either side, facing
// the aisle up to the treasure chest — where the Demon King's castle has
// its banners — a few of them long since toppled. In the courtyard, racks
// of weapons stand in pairs against the curtain wall, facing in. Laid with
// the furniture, before the floor, so the paving under them is whole and
// nothing grows through them.

import type { BlockFacing } from "@/Blocks/block-facing";
import type { DungeonTile } from "@/Dungeons/DungeonLayout";
import { throneRoomPillars } from "@/Dungeons/castle/castle-walls";
import type { TSeededRandom } from "@/Terrain/ChunkTerrainGenerator/seeded-random";
import { castleZoneAt } from "./castle-zones";
import { tileKey, type ICastleBuild } from "./CastleBuild";

/** How likely each suit of armour in the hall is still standing. */
export const CASTLE_ARMOR_STANDING_CHANCE = 0.85 as const satisfies number;
/** How many pairs of weapon racks stand in the courtyard (at most; fewer where there is no room). */
export const CASTLE_WEAPON_RACK_PAIRS = 2 as const satisfies number;

function isFree(build: ICastleBuild, col: number, row: number): boolean {
  return !build.isWall(col, row) && !build.taken.has(tileKey(col, row));
}

function place(build: ICastleBuild, [col, row]: DungeonTile, block_type: "SUIT_OF_ARMOR" | "WEAPON_RACK", facing: BlockFacing): void {
  build.taken.add(tileKey(col, row));
  build.emit({ col, row, y: build.site.floor_y + 1, block_type, facing });
}

/** A suit of armour before each pillar (the side nearer the throne), facing the aisle. */
function placeSuitsOfArmor(build: ICastleBuild, random: TSeededRandom): void {
  const { plan } = build.layout;
  for (const [col, row] of throneRoomPillars(plan)) {
    const standing: boolean = random() < CASTLE_ARMOR_STANDING_CHANCE;
    const tile: DungeonTile = [col, row - 1];
    if (standing && isFree(build, ...tile)) {
      place(build, tile, "SUIT_OF_ARMOR", col < plan.gate_col ? "east" : "west");
    }
  }
}

/** The courtyard tiles against the curtain wall's west and east inner faces, with the way they face. */
function rackSpots(build: ICastleBuild): { tile: DungeonTile; facing: BlockFacing }[] {
  const { plan } = build.layout;
  const { interior } = plan;
  const spots: { tile: DungeonTile; facing: BlockFacing }[] = [];
  for (let row = interior.row; row < interior.row + interior.depth; row++) {
    for (const [col, dc, facing] of [
      [interior.col, -1, "east"],
      [interior.col + interior.width - 1, 1, "west"],
    ] as const) {
      const free: boolean = castleZoneAt(plan, col, row) === "courtyard" && isFree(build, col, row);
      if (free && build.isWall(col + dc, row)) {
        spots.push({ tile: [col, row], facing });
      }
    }
  }
  return spots;
}

/** Pairs of racks, side by side along the wall, wherever two free tiles against it are found. */
function placeWeaponRacks(build: ICastleBuild, random: TSeededRandom): void {
  const spots = rackSpots(build);
  const at = new Map(spots.map((spot) => [tileKey(...spot.tile), spot]));
  let pairs: number = 0;
  while (pairs < CASTLE_WEAPON_RACK_PAIRS && spots.length > 0) {
    const [first] = spots.splice(Math.floor(random() * spots.length), 1);
    const [col, row] = first!.tile;
    const second = at.get(tileKey(col, row + 1));
    if (!isFree(build, col, row) || !second || !isFree(build, col, row + 1)) {
      continue;
    }
    place(build, first!.tile, "WEAPON_RACK", first!.facing);
    place(build, second.tile, "WEAPON_RACK", second.facing);
    pairs += 1;
  }
}

export function armAbandonedCastle(build: ICastleBuild, random: TSeededRandom): void {
  placeSuitsOfArmor(build, random);
  placeWeaponRacks(build, random);
}
