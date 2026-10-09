// castle-dungeon-layout.ts
//
// Rolls a castle dungeon's layout from a seed (see CastleLayoutSpec.ts):
// plan it, raise its walls and their ramparts, lay its ground, furnish it
// and stock it. The
// same seed always rolls the same castle — the terrain generator and the
// simulation both resolve it from the dungeon world's id. Everything that
// is not a plain wall or floor travels in the layout's `features`.

import {
  createSeededRandom,
  hashLatticeSeed,
} from "@/Terrain/ChunkTerrainGenerator/seeded-random";
import type { DungeonTile, IDungeonLayout } from "../DungeonLayout";
import type { IDungeonWallColumn } from "../dungeon-layout-features";
import { hasRoomForExitGate } from "../parse-dungeon-map";
import { tilesAround } from "../procedural/stocking";
import type { ICastleDungeonLayoutSpec } from "./CastleLayoutSpec";
import { createCastleGrid, isCastleWall, type ICastleGrid } from "./castle-geometry";
import { planCastle, type ICastlePlan } from "./castle-plan";
import { buildCastleWalls } from "./castle-walls";
import { raiseCastleRamparts } from "./castle-ramparts";
import { planCastleGround } from "./castle-ground";
import { furnishCastle } from "./castle-furnishings";
import { stockCastle } from "./castle-stocking";

/** Salts the layout seed so it never echoes the terrain's own hashes. */
const CASTLE_DUNGEON_SEED_SALT = 0xca57e1 as const satisfies number;

/**
 * @param wall the dungeon's own wall — the curtain wall's block and height
 *   (towers and the keep are built of it too, taller).
 */
export function generateCastleDungeonLayout(
  spec: ICastleDungeonLayoutSpec,
  seed: number,
  wall: IDungeonWallColumn,
): IDungeonLayout {
  const random = createSeededRandom(hashLatticeSeed(seed, 0, CASTLE_DUNGEON_SEED_SALT));
  const plan: ICastlePlan = planCastle(spec, random);
  const grid: ICastleGrid = createCastleGrid(plan.width, plan.depth);
  buildCastleWalls(grid, plan, spec, wall, random);
  const isWall = (col: number, row: number): boolean => isCastleWall(grid, col, row);
  if (!hasRoomForExitGate(isWall, plan.exit)) {
    throw new Error("A castle's throne room left no room for the way out");
  }
  const ramparts = raiseCastleRamparts(grid, plan, spec.ramparts, wall);
  const { blocks, braziers, taken } = furnishCastle(grid, plan, spec, ramparts.reserved);
  const entry: DungeonTile[] = tilesAround(plan.entry_centre).filter(
    ([col, row]) => !isWall(col, row),
  );
  for (const tile of entry) {
    taken.add(`${tile[0]},${tile[1]}`);
  }
  const monsters = stockCastle(grid, plan, spec, taken, random);
  return {
    width: plan.width,
    depth: plan.depth,
    walls: grid.walls,
    entry,
    exit: plan.exit,
    monsters,
    braziers,
    // Its monsters keep inside the curtain wall unless they are after someone
    monster_area: plan.castle,
    features: {
      wall_columns: grid.wall_columns,
      ground: planCastleGround(plan, spec),
      blocks: [...blocks, ...ramparts.blocks],
    },
  };
}
