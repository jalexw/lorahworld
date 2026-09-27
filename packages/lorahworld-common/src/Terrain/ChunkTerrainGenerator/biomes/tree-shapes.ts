// tree-shapes.ts
//
// The trees the biome generator grows, as data plus pure builders (a barrel
// over the `tree-shapes/` folder): each tree kind names its trunk and
// canopy blocks and a weighted list of variants, and each variant a trunk
// height range and a shape — the classic fixed stack of square canopy
// layers, or one of the procedural forms (round crowns, spreading giants,
// conifer spires, forked multi-stem trees, saguaros) whose stems, roots
// and crowns are rolled from the tree's own seed. `treeBlocks` turns a planned
// tree into its voxel blocks; a biome's tree roll names the kinds it grows.

export { TREE_KINDS } from "./tree-shapes/TreeKind";
export type { TreeKind } from "./tree-shapes/TreeKind";
export type {
  ICanopyLayer,
  ITreeKindDefinition,
  ITreeVariant,
  TIntegerRange,
  TreeForm,
  TreeShape,
  ILayeredTreeShape,
  IRoundTreeShape,
  ISpreadingTreeShape,
  IConiferTreeShape,
  IForkedTreeShape,
  ISaguaroTreeShape,
} from "./tree-shapes/TreeShape";
export {
  TREE_KIND_DEFINITIONS,
  getTreeKindDefinition,
  getTreeVariant,
  listTreeVariants,
  treeKindTrunkHeightRange,
} from "./tree-shapes/registry";
export {
  TREE_CHUNK_EDGE_MARGIN,
  TREE_MAX_REACH,
  treeShapeReach,
  treeVariantReach,
  treeVariantEdgeMargin,
  treeCells,
  treeBlocks,
} from "./tree-shapes/tree-blocks";
export type { ITreePlan } from "./tree-shapes/tree-blocks";
export type { ITreeCell, TreePart } from "./tree-shapes/tree-builder";
