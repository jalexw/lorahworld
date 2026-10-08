// castle-wall-walk.ts
//
// The walk along the top of a castle's curtain wall, as both castles that
// have one lay it out — the Demon King's and the overworld's abandoned
// castles: the band of the curtain wall inside its outer row (that row
// carries the parapet), and where a flight of stairs up the wall's inner
// face fits. Pure functions of the rolled plan; each builder raises the
// walk in its own blocks.

import type { DungeonTile } from "../DungeonLayout";
import type { IDungeonWallColumn } from "../dungeon-layout-features";
import { isInRect, type ITileRect } from "./castle-geometry";
import type { ICastlePlan } from "./castle-plan";

/** How many tiles in from the castle's outer edge a tile lies (0 on the edge; -1 outside). */
export function castleEdgeDistance(plan: ICastlePlan, col: number, row: number): number {
  const { castle } = plan;
  if (!isInRect(castle, col, row)) {
    return -1;
  }
  return Math.min(
    col - castle.col,
    row - castle.row,
    castle.col + castle.width - 1 - col,
    castle.row + castle.depth - 1 - row,
  );
}

/**
 * Whether a tile is on the wall walk: in the curtain wall's band, inside
 * its parapet row — where the walk runs, through any tower in its way.
 */
export function isCastleWallWalkTile(plan: ICastlePlan, col: number, row: number): boolean {
  const distance: number = castleEdgeDistance(plan, col, row);
  return distance >= 1 && distance < plan.curtain_thickness;
}

/** The courses a wall tile stands above the floor, its merlon not counted. */
export function wallCourses(column: IDungeonWallColumn): number {
  return column.merlon ? column.height - 1 : column.height;
}

/** What a flight of stairs needs to know of the castle it is laid in. */
export interface IWallWalkFlightSite {
  isWall(col: number, row: number): boolean;
  /** Whether a wall tile is a plain stretch of the curtain wall, no taller than the walk (not a tower). */
  isPlainCurtain(col: number, row: number): boolean;
  /** Whether a floor tile is already spoken for. */
  isTaken(col: number, row: number): boolean;
}

/**
 * A flight of stairs up the inner face of the curtain wall: a step per
 * course from its foot (its southernmost step) climbing north, the top
 * step level with the walk beside it.
 */
export interface IWallWalkFlight {
  readonly col: number;
  readonly foot: number;
  readonly steps: number;
}

/** The flight's tiles, from its foot up (step k at `foot - k`, k courses up). */
export function wallWalkFlightTiles(flight: IWallWalkFlight): DungeonTile[] {
  return Array.from({ length: flight.steps }, (_, step): DungeonTile => [flight.col, flight.foot - step]);
}

/** The tiles kept clear round a flight: the two before its foot and the one past its top. */
export function wallWalkFlightClearTiles(flight: IWallWalkFlight): DungeonTile[] {
  return [
    [flight.col, flight.foot + 1],
    [flight.col, flight.foot + 2],
    [flight.col, flight.foot - flight.steps],
  ];
}

/**
 * Where a flight of `steps` fits along one inner face of the curtain wall
 * in a courtyard: its foot's row, or null. Every step needs a floor tile
 * against a plain stretch of the curtain wall (not a tower: the top step
 * comes out on the walk), the two tiles south of the foot stay clear to
 * walk up to it, and the flight never leaves a pocket one tile deep at
 * either end to snag on.
 */
function findFlight(
  site: IWallWalkFlightSite,
  ward: ITileRect,
  col: number,
  wall_col: number,
  steps: number,
): number | null {
  const open = (row: number): boolean => !site.isWall(col, row) && !site.isTaken(col, row);
  const free = (row: number): boolean => open(row) && site.isPlainCurtain(wall_col, row);
  for (let foot = ward.row + ward.depth - 3; foot - steps + 1 >= ward.row; foot--) {
    const rows: number[] = Array.from({ length: steps }, (_, step) => foot - step);
    const top: number = foot - steps + 1;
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

/**
 * A flight up each of the curtain wall's west and east inner faces, in the
 * first courtyard going inward with room for it — `steps` courses, so the
 * top step comes out level with a walk that many courses up.
 */
export function planWallWalkFlights(
  plan: ICastlePlan,
  site: IWallWalkFlightSite,
  steps: number,
): IWallWalkFlight[] {
  const west_col: number = plan.interior.col;
  const east_col: number = plan.interior.col + plan.interior.width - 1;
  const flights: IWallWalkFlight[] = [];
  for (const [col, wall_col] of [
    [west_col, west_col - 1],
    [east_col, east_col + 1],
  ] as const) {
    for (const { rect: ward } of plan.wards) {
      const foot: number | null = findFlight(site, ward, col, wall_col, steps);
      if (foot !== null) {
        flights.push({ col, foot, steps });
        break;
      }
    }
  }
  return flights;
}
