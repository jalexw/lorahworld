// registry.ts
//
// Every tree kind, keyed by TREE_KINDS, with the lookups the planner, the
// generator and the wiki use.

import type { ITreeKindDefinition, ITreeVariant, TIntegerRange } from "./TreeShape";
import { TREE_KINDS, type TreeKind } from "./TreeKind";
import { OAK_TREE } from "./kinds/oak";
import { PINE_TREE } from "./kinds/pine";
import { ACACIA_TREE } from "./kinds/acacia";
import { JUNGLE_TREE } from "./kinds/jungle";
import { CHERRY_TREE } from "./kinds/cherry";
import { DEAD_TREE } from "./kinds/dead";
import { CACTUS_TREE } from "./kinds/cactus";
import { BIRCH_TREE } from "./kinds/birch";
import { MAPLE_TREE } from "./kinds/maple";
import { ASPEN_TREE } from "./kinds/aspen";

export const TREE_KIND_DEFINITIONS: Record<TreeKind, ITreeKindDefinition<TreeKind>> = {
  oak: OAK_TREE,
  pine: PINE_TREE,
  acacia: ACACIA_TREE,
  jungle: JUNGLE_TREE,
  cherry: CHERRY_TREE,
  dead: DEAD_TREE,
  cactus: CACTUS_TREE,
  birch: BIRCH_TREE,
  maple: MAPLE_TREE,
  aspen: ASPEN_TREE,
};

export function getTreeKindDefinition(
  kind: TreeKind,
): ITreeKindDefinition<TreeKind> {
  return TREE_KIND_DEFINITIONS[kind];
}

/** One of a kind's variants by id; throws for an id the kind does not grow. */
export function getTreeVariant(kind: TreeKind, variant_id: string): ITreeVariant {
  const variant = TREE_KIND_DEFINITIONS[kind].variants.find(
    (candidate) => candidate.id === variant_id,
  );
  if (!variant) {
    throw new Error(`Tree kind ${kind} has no variant ${variant_id}`);
  }
  return variant;
}

/** Every variant of every kind, kind by kind. */
export function listTreeVariants(): { kind: TreeKind; variant: ITreeVariant }[] {
  return TREE_KINDS.flatMap((kind) =>
    TREE_KIND_DEFINITIONS[kind].variants.map((variant) => ({ kind, variant })),
  );
}

/** The shortest and tallest trunk any variant of a kind grows. */
export function treeKindTrunkHeightRange(kind: TreeKind): TIntegerRange {
  const heights = TREE_KIND_DEFINITIONS[kind].variants.map(
    (variant) => variant.trunk_height,
  );
  return [
    Math.min(...heights.map(([min]) => min)),
    Math.max(...heights.map(([, max]) => max)),
  ];
}
