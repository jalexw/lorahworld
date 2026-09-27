// tree-builder.ts
//
// The sketchpad every tree shape draws on, in coordinates relative to the
// tree: (dx, dz) from the trunk cell, dy up from the cell the trunk is
// rooted in. Wood beats leaves (a trunk running up through a crown shows
// as wood), each cell holds one block, and nothing is kept beyond the
// variant's `reach` or with leaves on the ground — so whatever a shape
// draws, the tree stays inside its chunk and above the undergrowth.
// The parts the shapes are drawn with live in `tree-parts.ts`.
//
// Wood always stands in grounded columns. The physics sees the world as a
// heightfield — a column's ground is the top of its highest solid block —
// so a floating limb would turn the open air beneath it into an invisible
// wall. Shapes get their spread from stems, roots and foliage instead, and
// the tests hold every variant to it.

export type TreePart = "trunk" | "canopy";

export interface ITreeCell {
  readonly dx: number;
  readonly dy: number;
  readonly dz: number;
  readonly part: TreePart;
}

export interface ITreeBuilder {
  /** A wood cell: overwrites leaves, dropped beyond the reach or below ground. */
  log(dx: number, dy: number, dz: number): void;
  /** A leaf cell: never overwrites wood, dropped beyond the reach or on the ground. */
  leaf(dx: number, dy: number, dz: number): void;
  /** The cells drawn so far, in first-drawn order. */
  cells(): ITreeCell[];
}

export function createTreeBuilder(reach: number): ITreeBuilder {
  const drawn = new Map<string, ITreeCell>();
  const inReach = (dx: number, dz: number): boolean =>
    Math.abs(dx) <= reach && Math.abs(dz) <= reach;
  return {
    log(dx, dy, dz) {
      if (dy >= 0 && inReach(dx, dz)) {
        drawn.set(`${dx},${dy},${dz}`, { dx, dy, dz, part: "trunk" });
      }
    },
    leaf(dx, dy, dz) {
      const key = `${dx},${dy},${dz}`;
      if (dy >= 1 && inReach(dx, dz) && !drawn.has(key)) {
        drawn.set(key, { dx, dy, dz, part: "canopy" });
      }
    },
    cells: () => [...drawn.values()],
  };
}
