// TreeShape.ts
//
// How a tree grows, as data. A tree kind (oak, pine, birch...) names its
// blocks and a weighted list of *variants*; each variant pairs a trunk
// height range with a *shape* — one of the forms below, each built by its
// own pure builder in `shapes/`. The procedural forms draw their stems,
// roots, crowns and tiers from a per-tree random stream, so no two great
// oaks are quite alike, while the `layered` form is the fixed stack of
// square canopy layers every tree used to be.

import type { BlockType } from "@/Blocks/BlockType";

/** An inclusive integer range. */
export type TIntegerRange = readonly [min: number, max: number];

/** One square layer of canopy: `dy` above the trunk top, `radius` cells to each side. */
export interface ICanopyLayer {
  readonly dy: number;
  readonly radius: number;
}

/** The classic tree: a trunk wearing a fixed stack of square canopy layers. */
export interface ILayeredTreeShape {
  readonly form: "layered";
  readonly canopy: readonly ICanopyLayer[];
}

/** A trunk inside a rounded, ragged-edged ball (or egg) of leaves. */
export interface IRoundTreeShape {
  readonly form: "round";
  /** Horizontal radius of the crown, cells. */
  readonly crown_radius: TIntegerRange;
  /** Vertical radius of the crown, cells. */
  readonly crown_depth: TIntegerRange;
  /** Height of the crown's centre relative to the trunk top. */
  readonly crown_center: number;
  /** Chance each cell on the crown's rim is left out. */
  readonly ragged: number;
}

/**
 * A big tree: a tall trunk (one column or a massive 2×2 one), perhaps on
 * buttress roots, under a broad crown with satellite clusters of leaves
 * bulging out of it round the compass at different heights.
 */
export interface ISpreadingTreeShape {
  readonly form: "spreading";
  /** Columns per side of the trunk: 1, or 2 for a 2×2 giant. */
  readonly trunk_width: 1 | 2;
  /** Buttress roots flaring from the base on distinct sides. */
  readonly roots?: TIntegerRange;
  /** Horizontal radius of the crown over the trunk top. */
  readonly crown_radius: TIntegerRange;
  readonly clusters: TIntegerRange;
  /** How far out (Chebyshev) each cluster's centre sits from the trunk. */
  readonly cluster_distance: TIntegerRange;
  /** Horizontal radius of each cluster. */
  readonly cluster_radius: TIntegerRange;
  /** Clusters sit from the trunk top down to this many blocks below it. */
  readonly cluster_zone: number;
  readonly ragged: number;
}

/** A tall spire of alternating tiers that widen towards the ground. */
export interface IConiferTreeShape {
  readonly form: "conifer";
  /** Blocks of bare trunk below the lowest tier. */
  readonly bare_trunk: TIntegerRange;
  readonly max_radius: number;
  /** Tiers down from the top before the spire widens by another cell. */
  readonly tier_growth: number;
  readonly ragged: number;
}

/**
 * A tree that splits at the ground into several stems of different
 * heights, each wearing its own crown: flat discs (an acacia), a small ball
 * (a clump of birches) or none (a dead snag).
 */
export interface IForkedTreeShape {
  readonly form: "forked";
  /** Extra stems beside the main trunk. */
  readonly stems: TIntegerRange;
  /** How many blocks shorter than the main trunk each extra stem is. */
  readonly stem_drop: TIntegerRange;
  readonly crown: "disc" | "blob" | "none";
  readonly crown_radius: TIntegerRange;
  readonly roots?: TIntegerRange;
  readonly ragged: number;
}

/** A cactus column with arms that turn out and up. */
export interface ISaguaroTreeShape {
  readonly form: "saguaro";
  readonly arms: TIntegerRange;
}

export type TreeShape =
  | ILayeredTreeShape
  | IRoundTreeShape
  | ISpreadingTreeShape
  | IConiferTreeShape
  | IForkedTreeShape
  | ISaguaroTreeShape;

export type TreeForm = TreeShape["form"];

/** One way a tree kind can grow; a kind's variants are rolled by weight. */
export interface ITreeVariant {
  /** Unique across every kind. */
  readonly id: string;
  readonly display_name: string;
  readonly weight: number;
  /** Inclusive trunk height range in blocks. */
  readonly trunk_height: TIntegerRange;
  readonly shape: TreeShape;
}

export interface ITreeKindDefinition<Kind extends string = string> {
  readonly kind: Kind;
  readonly display_name: string;
  readonly trunk_block: BlockType;
  /** What the canopy is made of; null for bare trunks (dead trees, cacti). */
  readonly canopy_block: BlockType | null;
  readonly variants: readonly ITreeVariant[];
  /**
   * How often (0..1) a tree of this kind carries a wild bee hive hanging
   * beside its trunk under the canopy (see `bee-hives.ts`); omitted for the
   * kinds bees never nest in.
   */
  readonly bee_hive_chance?: number;
  /**
   * How often (0..1) a tree of this kind carries a wild bird's nest sitting
   * on a bough of its crown — or, for a bare trunk, on top of it (see
   * `bird-nests.ts`); omitted for the kinds birds never nest in.
   */
  readonly bird_nest_chance?: number;
}
