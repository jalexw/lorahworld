// castle-geometry.ts
//
// Rectangles of tiles and the little grid the castle's walls are built on:
// which tiles are wall, and how tall (and of what) each wall tile stands.

import type { DungeonTile } from "../DungeonLayout";
import type { IDungeonWallColumn } from "../dungeon-layout-features";

/** A rectangle of tiles: `width` × `depth` from (col, row). */
export interface ITileRect {
  readonly col: number;
  readonly row: number;
  readonly width: number;
  readonly depth: number;
}

export function rectTiles(rect: ITileRect): DungeonTile[] {
  const tiles: DungeonTile[] = [];
  for (let row = rect.row; row < rect.row + rect.depth; row++) {
    for (let col = rect.col; col < rect.col + rect.width; col++) {
      tiles.push([col, row]);
    }
  }
  return tiles;
}

export function isOnRectEdge(rect: ITileRect, col: number, row: number): boolean {
  return (
    col === rect.col ||
    row === rect.row ||
    col === rect.col + rect.width - 1 ||
    row === rect.row + rect.depth - 1
  );
}

export function isInRect(rect: ITileRect, col: number, row: number): boolean {
  return (
    col >= rect.col &&
    row >= rect.row &&
    col < rect.col + rect.width &&
    row < rect.row + rect.depth
  );
}

/** The rectangle shrunk by `by` tiles on every side. */
export function insetRect(rect: ITileRect, by: number): ITileRect {
  return {
    col: rect.col + by,
    row: rect.row + by,
    width: rect.width - 2 * by,
    depth: rect.depth - 2 * by,
  };
}

/** The walled map being built: 1 wall / 0 floor, and each wall tile's column. */
export interface ICastleGrid {
  readonly width: number;
  readonly depth: number;
  readonly walls: Uint8Array;
  readonly wall_columns: Map<number, IDungeonWallColumn>;
}

export function createCastleGrid(width: number, depth: number): ICastleGrid {
  return { width, depth, walls: new Uint8Array(width * depth), wall_columns: new Map() };
}

function isOnGrid(grid: ICastleGrid, col: number, row: number): boolean {
  return col >= 0 && row >= 0 && col < grid.width && row < grid.depth;
}

export function isCastleWall(grid: ICastleGrid, col: number, row: number): boolean {
  return !isOnGrid(grid, col, row) || grid.walls[row * grid.width + col] === 1;
}

export function setCastleWall(
  grid: ICastleGrid,
  col: number,
  row: number,
  column: IDungeonWallColumn,
): void {
  if (!isOnGrid(grid, col, row)) {
    return;
  }
  grid.walls[row * grid.width + col] = 1;
  grid.wall_columns.set(row * grid.width + col, column);
}

export function clearCastleWall(grid: ICastleGrid, col: number, row: number): void {
  if (!isOnGrid(grid, col, row)) {
    return;
  }
  grid.walls[row * grid.width + col] = 0;
  grid.wall_columns.delete(row * grid.width + col);
}

/**
 * Build a block of wall over a rectangle, `height` tall — crenellated
 * along `edge` (every other tile of it a merlon one block taller), when
 * given: the whole rectangle's rim for a tower, or the outer face's rect
 * for a stretch of curtain wall. Every tile along that edge is marked a
 * `parapet` and every merlon a `merlon`, so a builder that crowns its walls
 * with battlement blocks (the overworld's castles) knows where they go.
 */
export function buildCastleWall(
  grid: ICastleGrid,
  rect: ITileRect,
  column: IDungeonWallColumn,
  battlements: ITileRect | null = rect,
): void {
  for (const [col, row] of rectTiles(rect)) {
    const merlon: boolean =
      battlements !== null && isOnRectEdge(battlements, col, row) && (col + row) % 2 === 0;
    const parapet: boolean = battlements !== null && isOnRectEdge(battlements, col, row);
    setCastleWall(
      grid,
      col,
      row,
      merlon
        ? { ...column, height: column.height + 1, parapet: true, merlon: true }
        : parapet
          ? { ...column, parapet: true }
          : column,
    );
  }
}

/** Carve floor over a rectangle (a gate through a wall). */
export function carveCastleFloor(grid: ICastleGrid, rect: ITileRect): void {
  for (const [col, row] of rectTiles(rect)) {
    clearCastleWall(grid, col, row);
  }
}
