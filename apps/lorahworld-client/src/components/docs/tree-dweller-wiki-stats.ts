// tree-dweller-wiki-stats.ts
//
// The blocks the biome generators set in some trees' boughs — wild bee
// hives and birds' nests — documented on their items from the tree
// registry: which tree kinds carry one, how often, and where those trees
// grow ("Found wild"). A block another tree kind starts to carry (a new
// `*_chance` on the kinds) is one line in TREE_CARRIED_BLOCKS.

import type { BlockType } from "@lorahworld/common/Blocks";
import {
  TREE_KINDS,
  TREE_KIND_DEFINITIONS,
  listBiomeDefinitions,
  type IBiomeDefinition,
  type ITreeKindDefinition,
  type TreeKind,
} from "@lorahworld/common/ChunkTerrainGenerator";
import type { WikiStat } from "./wiki-stat-list";
import { formatList, formatPercent } from "./stat-formatting";

/** How often each tree kind carries a block wild, by block type. */
const TREE_CARRIED_BLOCKS: Partial<Record<BlockType, (kind: ITreeKindDefinition<TreeKind>) => number>> = {
  BEE_HIVE: (kind) => kind.bee_hive_chance ?? 0,
  BIRD_NEST: (kind) => kind.bird_nest_chance ?? 0,
};

/** Where in the tree each block is found, for the hint. */
const TREE_CARRIED_WHERE: Partial<Record<BlockType, string>> = {
  BEE_HIVE: "hanging beside the trunk under the canopy",
  BIRD_NEST: "sitting on a bough of the crown, or on top of a bare trunk",
};

export interface ITreeCarryingBlock {
  readonly definition: ITreeKindDefinition<TreeKind>;
  readonly chance: number;
  readonly biomes: readonly IBiomeDefinition[];
}

/** The tree kinds that carry a block wild, with how often and the biomes growing them. */
export function listTreesCarryingBlock(block_type: BlockType): ITreeCarryingBlock[] {
  const chanceOf = TREE_CARRIED_BLOCKS[block_type];
  if (!chanceOf) {
    return [];
  }
  return TREE_KINDS.map((kind) => TREE_KIND_DEFINITIONS[kind])
    .map((definition) => ({
      definition,
      chance: chanceOf(definition),
      biomes: listBiomeDefinitions().filter((biome) =>
        (biome.trees?.kinds ?? []).some((entry) => entry.kind === definition.kind && entry.weight > 0),
      ),
    }))
    .filter(({ chance }) => chance > 0);
}

/** "Found wild": "Oak 12%, Birch 12%, …" — the trees a block grows in on its own. */
export function buildWildInTreesWikiStats(block_type: BlockType): WikiStat[] {
  const trees = listTreesCarryingBlock(block_type);
  if (trees.length === 0) {
    return [];
  }
  const biomes = new Set<string>();
  for (const { biomes: growing } of trees) {
    for (const biome of growing) {
      biomes.add(biome.display_name);
    }
  }
  return [
    {
      label: "Found wild",
      value: trees.map(({ definition, chance }) => `${definition.display_name} ${formatPercent(chance)}`).join(", "),
      hint: `In that share of those trees, ${TREE_CARRIED_WHERE[block_type] ?? "in their boughs"} — growing in ${formatList([...biomes])}`,
    },
  ];
}
