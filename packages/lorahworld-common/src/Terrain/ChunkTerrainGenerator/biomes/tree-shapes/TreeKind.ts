// TreeKind.ts
//
// The kinds of tree the biome generator grows. Each kind names its blocks
// and its variants in its own module under `kinds/`; `registry.ts` keys
// them by this list, so a kind without a definition is a type error.

export const TREE_KINDS = [
  "oak",
  "pine",
  "acacia",
  "jungle",
  "cherry",
  "dead",
  "cactus",
  "birch",
  "maple",
  "aspen",
] as const satisfies readonly string[];

export type TreeKind = (typeof TREE_KINDS)[number];
