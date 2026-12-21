// VillageFlora.ts
//
// What grows in a village, as data: a flora per kind of land a village may
// stand in (see `registry.ts` for which biome has which). The village's
// style says what it is built of; the flora what is planted between — its
// trees, flowers, crops and hedges, and what comes up on its open ground.

import type { BlockType } from "@/Blocks/BlockType";
import type { PrefabId } from "@/Prefabs/PrefabType";
import type { BoulderKind } from "@/Terrain/ChunkTerrainGenerator/biomes/boulder-kinds";
import type { IVillageTreeWeight } from "../decor/greenery/village-trees";
import type { IVillageYardTree } from "../decor/yards/small-tree";

export const villageFloraIds = [
  "temperate",
  "blossom",
  "autumn",
  "boreal",
  "frozen",
  "alpine",
  "bleak",
  "savanna",
  "desert",
  "jungle",
  "coast",
] as const;
export type TVillageFloraId = (typeof villageFloraIds)[number];

/** What villagers plant, in place of what their style would. */
export interface IVillagePlanting {
  /** In its beds and strewn over its open ground. */
  readonly flowers: readonly BlockType[];
  /** In its back yards' patches, a kind to a row; none of them solid. */
  readonly crops: readonly BlockType[];
  /**
   * The share of its style's hedges it keeps: the rest of its boundaries are
   * the style's own fence or wall — all of them, the clipped hedges of the
   * square and the lanes too, where this is 0.
   */
  readonly hedges: number;
  /** Small-crowned, the crowns VILLAGE_OVERHEAD_CLEARANCE or more up: they lean over the road. */
  readonly street_trees: readonly IVillageTreeWeight[];
  /** Their crowns as high: the square is walked under them. */
  readonly square_trees: readonly IVillageTreeWeight[];
  readonly trees: readonly IVillageTreeWeight[];
  /** The small trees of its back yards; none, and the yards have none. */
  readonly yard_trees: readonly IVillageYardTree[];
}

/** What of a flora is thicker or thinner than a green land's (see `decor/greenery/ground-features.ts`). */
export type TVillageGrowth = "tree" | "copse" | "bushes" | "flowers" | "rocks" | "boulder";

/** What comes up on a village's open ground. A block listed twice comes up twice as often. */
export interface IVillageGrounds {
  /** How many times as often each thing turns up there as in a green land; omitted, as often. */
  readonly growth: Readonly<Partial<Record<TVillageGrowth, number>>>;
  /** How many times as often its homes have a bed, a patch of crops or a tree. */
  readonly gardens: number;
  /** Under its copses. */
  readonly undergrowth: readonly BlockType[];
  readonly bushes: readonly BlockType[];
  /** Among the flowers of its open ground. */
  readonly tufts: readonly BlockType[];
  readonly rocks: readonly BlockType[];
  readonly boulder: BoulderKind;
  /** What the raised beds of its square are filled with. */
  readonly bed_soil: BlockType;
  /** What climbs its houses' bare walls, if anything does. */
  readonly climber: BlockType | null;
}

export interface IVillageFlora {
  readonly flora_id: TVillageFloraId;
  readonly display_name: string;
  /** Omitted, the village plants what its style would. */
  readonly planting?: IVillagePlanting;
  /**
   * How many times more (or less) often a village on this land builds a
   * prefab, over its style's own weights; omitted, as often. For the plots
   * that are planted in themselves — no orchard in the dunes, no lily pond
   * on the ice — and what such a land keeps instead.
   */
  readonly builds?: Readonly<Partial<Record<PrefabId, number>>>;
  readonly grounds: IVillageGrounds;
}
