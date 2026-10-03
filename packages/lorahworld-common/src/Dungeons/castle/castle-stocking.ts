// castle-stocking.ts
//
// Who holds a castle: the boss before the throne (the objective's target),
// a pair of gate guards at the gatehouse, at every inner gate and at the
// keep's door, the court in the throne room's hall, and a few monsters
// prowling each courtyard — the outer ones from one roster, the innermost
// (round the keep) from a deadlier one. Nobody stands in a wall, on a
// brazier, a banner or the throne, or where the way out will open.

import { pickWeighted } from "@/Combat/weighted-pick";
import type { MobTypeId } from "@/Combat/MobType";
import { integerInRange, type TSeededRandom } from "@/Terrain/ChunkTerrainGenerator/seeded-random";
import type { IDungeonRosterEntry } from "../DungeonType";
import type { DungeonTile, IDungeonMonsterSpawn } from "../DungeonLayout";
import type { ICastleDungeonLayoutSpec } from "./CastleLayoutSpec";
import { isCastleWall, isInRect, rectTiles, type ICastleGrid, type ITileRect } from "./castle-geometry";
import { CASTLE_GATE_WIDTH, type ICastlePlan } from "./castle-plan";

const tileKey = (tile: DungeonTile): string => `${tile[0]},${tile[1]}`;

/** The tiles a gate's pair of guards stand on: either side of it, a row inside. */
function gateGuardTiles(gate_col: number, row: number): DungeonTile[] {
  const flank: number = Math.floor(CASTLE_GATE_WIDTH / 2) + 1;
  return [
    [gate_col - flank, row],
    [gate_col + flank, row],
  ];
}

export function stockCastle(
  grid: ICastleGrid,
  plan: ICastlePlan,
  spec: ICastleDungeonLayoutSpec,
  taken: Set<string>,
  random: TSeededRandom,
): IDungeonMonsterSpawn[] {
  const monsters: IDungeonMonsterSpawn[] = [];
  const isFree = (tile: DungeonTile): boolean =>
    !isCastleWall(grid, tile[0], tile[1]) && !taken.has(tileKey(tile));
  const post = (mob_type_id: MobTypeId, tile: DungeonTile, boss: boolean = false): void => {
    if (!isFree(tile)) {
      return;
    }
    taken.add(tileKey(tile));
    monsters.push({ spawn_id: monsters.length, mob_type_id, tile, boss });
  };
  const postRolled = (
    roster: readonly IDungeonRosterEntry[],
    count: number,
    tiles: DungeonTile[],
  ): void => {
    const free: DungeonTile[] = tiles.filter(isFree);
    for (let i = 0; i < count && free.length > 0; i++) {
      const [tile] = free.splice(Math.floor(random() * free.length), 1);
      const entry = pickWeighted(roster, random);
      if (tile && entry) {
        post(entry.mob_type_id, tile);
      }
    }
  };

  post(spec.boss, plan.boss, true);

  // The gate guards: inside the gatehouse, inside each inner gate, before the keep's door
  const interiorBottom: number = plan.interior.row + plan.interior.depth - 1;
  for (const tile of gateGuardTiles(plan.gate_col, interiorBottom - 1)) {
    post(spec.gate_guard, tile);
  }
  plan.wards.slice(1).forEach((ward) => {
    for (const tile of gateGuardTiles(ward.gate_col, ward.rect.row + ward.rect.depth - 1)) {
      post(spec.gate_guard, tile);
    }
  });
  for (const tile of gateGuardTiles(plan.gate_col, plan.keep.row + plan.keep.depth)) {
    post(spec.gate_guard, tile);
  }

  // The court, in the hall south of the way out
  const hall: ITileRect = {
    ...plan.throne_room,
    row: plan.exit[1] + 3,
    depth: plan.throne_room.row + plan.throne_room.depth - (plan.exit[1] + 3),
  };
  postRolled(spec.court_roster, integerInRange(spec.court_size, random()), rectTiles(hall));

  // The courtyards (the keep is no courtyard)
  plan.wards.forEach((ward, index) => {
    const innermost: boolean = index === plan.wards.length - 1;
    postRolled(
      innermost ? spec.inner_ward_roster : spec.outer_ward_roster,
      integerInRange(spec.ward_monsters, random()),
      rectTiles(ward.rect).filter(([col, row]) => !isInRect(plan.keep, col, row)),
    );
  });
  return monsters;
}
