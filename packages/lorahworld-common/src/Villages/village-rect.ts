// village-rect.ts
//
// Rectangles of cells (both corners inclusive) for laying a village out:
// overlap with a margin, containment, growing one by another. Pure.

export interface IVillageRect {
  readonly min_x: number;
  readonly min_z: number;
  readonly max_x: number;
  readonly max_z: number;
}

/** Whether two rects come within `margin` cells of each other (0: share a cell). */
export function rectsOverlap(a: IVillageRect, b: IVillageRect, margin: number = 0): boolean {
  return (
    a.min_x - margin <= b.max_x &&
    b.min_x - margin <= a.max_x &&
    a.min_z - margin <= b.max_z &&
    b.min_z - margin <= a.max_z
  );
}

export function rectContains(outer: IVillageRect, inner: IVillageRect): boolean {
  return (
    inner.min_x >= outer.min_x &&
    inner.max_x <= outer.max_x &&
    inner.min_z >= outer.min_z &&
    inner.max_z <= outer.max_z
  );
}

export function rectContainsCell(rect: IVillageRect, x: number, z: number): boolean {
  return x >= rect.min_x && x <= rect.max_x && z >= rect.min_z && z <= rect.max_z;
}

/** The smallest rect holding all of them. */
export function rectUnion(rects: readonly IVillageRect[]): IVillageRect {
  return {
    min_x: Math.min(...rects.map((rect) => rect.min_x)),
    min_z: Math.min(...rects.map((rect) => rect.min_z)),
    max_x: Math.max(...rects.map((rect) => rect.max_x)),
    max_z: Math.max(...rects.map((rect) => rect.max_z)),
  };
}

export function growRect(rect: IVillageRect, by: number): IVillageRect {
  return {
    min_x: rect.min_x - by,
    min_z: rect.min_z - by,
    max_x: rect.max_x + by,
    max_z: rect.max_z + by,
  };
}

export function translateRect(rect: IVillageRect, dx: number, dz: number): IVillageRect {
  return {
    min_x: rect.min_x + dx,
    min_z: rect.min_z + dz,
    max_x: rect.max_x + dx,
    max_z: rect.max_z + dz,
  };
}
