// castle-ramparts.ts
//
// The Demon King's castle's ramparts — the walls the overworld's abandoned
// castles stand behind, in unbreakable demonstone: a curtain wall thick
// enough to walk on, its walk running all the way round — through a
// passage in every tower it meets and over the gate on a lintel — behind
// an unbroken parapet two blocks high along its outer edge (a course of
// wall crowned with a battlement, too high to jump); battlements crowning
// the towers, the keep and the cross walls in place of their merlons; and
// a flight of stairs up each side of the curtain wall's inner face.
//
// Raised on the grid `buildCastleWalls` built: the wall columns are
// reshaped (crowned, or pierced by the walk's passage) and the lintel and
// the stairs are laid as feature blocks. Nothing the monsters need is
// walled off: they see the world as it stands, so they walk under the
// lintel and up the stairs (see `mob-movement.ts`).

import type { BlockType } from "@/Blocks/BlockType";
import type { DungeonTile } from "../DungeonLayout";
import type { IDungeonFeatureBlock, IDungeonWallColumn } from "../dungeon-layout-features";
import { isCastleWall, rectTiles, type ICastleGrid } from "./castle-geometry";
import type { ICastlePlan } from "./castle-plan";
import { castleGateRect } from "./castle-walls";
import {
  castleEdgeDistance,
  planWallWalkFlights,
  wallCourses,
  wallWalkFlightClearTiles,
  wallWalkFlightTiles,
} from "./castle-wall-walk";

export interface ICastleRampartsSpec {
  /** Open courses over the walk where it passes through a tower. */
  readonly wall_walk_headroom: number;
  /** How many courses high the gate opens under the lintel carrying the walk. */
  readonly gate_height: number;
  /** What crowns a parapet, and what the stairs up to the walk are. */
  readonly battlement_block: BlockType;
  readonly stairs_block: BlockType;
}

export interface ICastleRamparts {
  /** The lintel over the gate and the flights of stairs. */
  readonly blocks: IDungeonFeatureBlock[];
  /** The stairs' tiles, and those kept clear before and past them. */
  readonly reserved: DungeonTile[];
}

/** A wall tile's column, as the ramparts build it. */
function rampartColumn(
  plan: ICastlePlan,
  spec: ICastleRampartsSpec,
  wall: IDungeonWallColumn,
  col: number,
  row: number,
  column: IDungeonWallColumn,
): IDungeonWallColumn {
  const courses: number = wallCourses(column);
  const distance: number = castleEdgeDistance(plan, col, row);
  const on_walk_line: boolean = distance >= 0 && distance < plan.curtain_thickness;
  if (on_walk_line && courses <= wall.height) {
    // The curtain wall itself: the parapet along its outer edge, the walk inside it
    return distance === 0
      ? { block_type: column.block_type, height: wall.height + 1, crown: spec.battlement_block }
      : { block_type: column.block_type, height: wall.height };
  }
  const tunnelled: boolean = on_walk_line && distance >= 1;
  if (!column.parapet && !tunnelled) {
    return column; // the cavern's rim, the throne room's pillars
  }
  return {
    block_type: column.block_type,
    height: courses,
    ...(column.parapet ? { crown: spec.battlement_block } : {}),
    ...(tunnelled ? { passage: [wall.height, wall.height + spec.wall_walk_headroom] as const } : {}),
  };
}

/** The lintel over the gate, level with the walk, and the parapet along its outer edge. */
function gateLintel(plan: ICastlePlan, spec: ICastleRampartsSpec, wall: IDungeonWallColumn): IDungeonFeatureBlock[] {
  const blocks: IDungeonFeatureBlock[] = [];
  for (const tile of rectTiles(castleGateRect(plan))) {
    for (let up = spec.gate_height; up < wall.height; up++) {
      blocks.push({ block_type: wall.block_type, tile, up });
    }
    if (castleEdgeDistance(plan, tile[0], tile[1]) === 0) {
      blocks.push({ block_type: wall.block_type, tile, up: wall.height });
      blocks.push({ block_type: spec.battlement_block, tile, up: wall.height + 1 });
    }
  }
  return blocks;
}

export function raiseCastleRamparts(
  grid: ICastleGrid,
  plan: ICastlePlan,
  spec: ICastleRampartsSpec,
  wall: IDungeonWallColumn,
): ICastleRamparts {
  for (const [index, column] of grid.wall_columns) {
    const col: number = index % grid.width;
    const row: number = Math.floor(index / grid.width);
    grid.wall_columns.set(index, rampartColumn(plan, spec, wall, col, row, column));
  }
  const blocks: IDungeonFeatureBlock[] = gateLintel(plan, spec, wall);
  const reserved: DungeonTile[] = [];
  const flights = planWallWalkFlights(
    plan,
    {
      isWall: (col, row) => isCastleWall(grid, col, row),
      isPlainCurtain: (col, row) => {
        const column = grid.wall_columns.get(row * grid.width + col);
        return column !== undefined && isCastleWall(grid, col, row) && wallCourses(column) === wall.height;
      },
      isTaken: () => false,
    },
    wall.height,
  );
  for (const flight of flights) {
    // A step per course, climbing north, each on a stack of the wall's stone
    wallWalkFlightTiles(flight).forEach((tile, step) => {
      for (let up = 0; up < step; up++) {
        blocks.push({ block_type: wall.block_type, tile, up });
      }
      blocks.push({ block_type: spec.stairs_block, tile, up: step, facing: "south" });
      reserved.push(tile);
    });
    reserved.push(...wallWalkFlightClearTiles(flight));
  }
  return { blocks, reserved };
}
