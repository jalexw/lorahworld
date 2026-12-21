// VillageStreetscape.ts
//
// What a village's streets are like, as data, in two halves: how grand they
// are is the kind of village's (`IVillageStreetscape`, on its spec — a
// town's cobbles, a village's dirt), what they are made and planted with is
// the style's (`IVillageStreetPalette`, on its palette).

import type { BlockType } from "@/Blocks/BlockType";
import type { TerrainType } from "@/Terrain";
import type { TVillageRange } from "../../VillageSpec";
import type { IVillageTreeWeight } from "../greenery/village-trees";

/** A surface broken up by patches of another. */
export interface IVillagePaving {
  readonly base: TerrainType;
  /** What shows through it; omitted, the style's own `worn_ground`. */
  readonly patch?: TerrainType;
  /** Patches lie where a noise in 0..1 (0.5 on average) falls below this. */
  readonly patch_below: number;
}

/** Paving out to a share of the village's extent (the last of a list reaches on past its own). */
export interface IVillagePavingReach extends IVillagePaving {
  readonly reach: number;
}

/** What stands either side of a main road's end. */
export interface IVillageGateSpec {
  /** Blocks to a post, below its lantern. */
  readonly height: number;
  /** What the posts are made of; omitted, the style's `gate_post`. */
  readonly post?: BlockType;
  /** The post's topmost block, when it is another. */
  readonly cap?: BlockType;
  /** Hung on the side of each post that travellers come from. */
  readonly banner?: BlockType;
  /** How far the broken line of hedge or wall runs out from each post. */
  readonly boundary: TVillageRange;
}

export interface IVillageStreetscape {
  readonly square: IVillagePaving;
  readonly roads: readonly IVillagePavingReach[];
  readonly lanes: readonly IVillagePavingReach[];
  /** The footpaths from the doors; omitted, the style's `footpath` throughout. */
  readonly paths?: readonly IVillagePavingReach[];
  /** How many benches look on to the centrepiece. */
  readonly benches: number;
  /** How many hedged flower beds and benches line the square's edge. */
  readonly square_pieces: number;
  /** How many trees with a seat round the trunk stand at the square's corners. */
  readonly square_trees: TVillageRange;
  readonly gate: IVillageGateSpec;
  /** How many lanterned arches at most stand over the mouths of lanes. */
  readonly lane_arches: number;
  /** How far apart trees are tried for along each side of a main road; omitted, none are planted. */
  readonly street_tree_spacing?: number;
}

/** What a style's streets are made of and planted with. */
export interface IVillageStreetPalette {
  /** What shows through its square and streets where they are worn. */
  readonly worn_ground: TerrainType;
  readonly footpath: TerrainType;
  /** Stairs, set side by side as a bench. */
  readonly bench: BlockType;
  readonly gate_post: BlockType;
  /** The hedge, fence or low wall at its edge and along its lanes. */
  readonly boundary: BlockType;
  /** Small-crowned trees along the streets, their crowns over a walker's head. */
  readonly street_trees: readonly IVillageTreeWeight[];
  /** The trees of its square, their crowns over a walker's head. */
  readonly square_trees: readonly IVillageTreeWeight[];
  /** The trees of its open ground. */
  readonly trees: readonly IVillageTreeWeight[];
}
