// village-ground-sketch.ts
//
// The land a village stands on, as whoever planned its site sampled it: a
// coarse grid of ground heights over its footprint, carried on the site
// (`IVillageSite.ground`) so everything about the village — the level each
// building stands at, how its roads climb, the ground the generator shapes
// under it — is a pure function of its plan. A site with no sketch stands
// on ground level at its `floor_y` everywhere. Pure.

/** Ground heights sampled every `step` cells over a rect of the world. */
export interface IVillageGroundSketch {
  /** The world vertex the first sample lies at. */
  readonly origin_x: number;
  readonly origin_z: number;
  /** How many cells apart the samples lie, along x and z alike. */
  readonly step: number;
  /** Samples along x, and along z. */
  readonly columns: number;
  readonly rows: number;
  /** Row-major: sample (i, j) — at world (origin_x + i·step, origin_z + j·step) — is `heights[j·columns + i]`. */
  readonly heights: readonly number[];
}
