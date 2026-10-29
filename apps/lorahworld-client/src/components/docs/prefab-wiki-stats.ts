// prefab-wiki-stats.ts
//
// The wiki's numbers for the map editor's prefabs (see
// `@lorahworld/common/Prefabs`): each one's size as it is first placed (a
// rolled castle, a typical one's), how many blocks it lays and of what,
// and whether a seed changes it. Pure.

import type { BlockType } from "@lorahworld/common/Blocks";
import {
  MAX_PREFAB_FOUNDATION_DEPTH,
  type IPrefabDefinition,
  type IPrefabPlacement,
  type PrefabId,
} from "@lorahworld/common/Prefabs";
import { MAP_EDITOR_REACH } from "@lorahworld/common/MapEditor";
import type { WikiStat } from "./wiki-stat-list";
import { formatDistance, formatNumber } from "./stat-formatting";

/** The seed the wiki's typical rolled prefab is placed with. */
const SAMPLE_PREFAB_SEED = 1 as const satisfies number;

export function prefabWikiAnchorId(prefab_id: PrefabId): string {
  return `prefab-${prefab_id.replaceAll("_", "-")}`;
}

function samplePlacement(prefab: IPrefabDefinition): IPrefabPlacement {
  return prefab.place({ anchor: [0, 0, 0], rotation: 0, seed: SAMPLE_PREFAB_SEED });
}

/** How many blocks of each type a prefab lays, most first. */
export function countPrefabBlocks(prefab: IPrefabDefinition): { block_type: BlockType; count: number }[] {
  const counts = new Map<BlockType, number>();
  for (const { block_type } of samplePlacement(prefab).blocks) {
    counts.set(block_type, (counts.get(block_type) ?? 0) + 1);
  }
  return [...counts.entries()]
    .map(([block_type, count]) => ({ block_type, count }))
    .sort((a, b) => b.count - a.count);
}

export function buildPrefabWikiStats(prefab: IPrefabDefinition): WikiStat[] {
  const { blocks, bounds } = samplePlacement(prefab);
  const width: number = bounds.max[0] - bounds.min[0] + 1;
  const depth: number = bounds.max[2] - bounds.min[2] + 1;
  const height: number = bounds.max[1] - bounds.min[1] + 1;
  return [
    {
      label: prefab.seeded ? "Typical size" : "Size",
      value: `${width} × ${depth} blocks, ${height} tall`,
      hint: "The cells it claims, front facing south: whatever stands there is cleared when it is set down.",
    },
    { label: prefab.seeded ? "Typical blocks" : "Blocks", value: formatNumber(blocks.length) },
    {
      label: "Seed",
      value: prefab.seeded ? "Rolled from one — every seed another" : "The same wherever it stands",
    },
    {
      label: "Foundation",
      value: `Down to the ground, at most ${MAX_PREFAB_FOUNDATION_DEPTH} blocks`,
      hint: "Where the ground falls away under it, it is propped up (a castle on its plinth).",
    },
    {
      label: "Set down from",
      value: formatDistance(MAP_EDITOR_REACH),
      hint: "The map editor's reach: the cell it is set in must be this close.",
    },
  ];
}
