// village-styles.ts
//
// The styles a village is built in: a village rolls one of its spec's, and
// it runs through all of it — which houses it mostly builds (weights over
// the spec's own), and the palette its decor is made of (see `decor/`) — so
// one village is thatch and plaster behind picket fences, the next stone
// and brick, another a huddle of log cabins. What a style plants is what it
// would in a green land; elsewhere the village's flora takes its place
// (`flora/`).

import type { BlockType } from "@/Blocks/BlockType";
import type { PrefabId } from "@/Prefabs/PrefabType";
import type { IVillageStreetPalette } from "./decor/streets/VillageStreetscape";
import type { IVillageYardTree } from "./decor/yards/small-tree";

export const villageStyleIds = ["thatch_and_plaster", "stone_and_brick", "timber_and_log"] as const;
export type TVillageStyleId = (typeof villageStyleIds)[number];

/** What a village's decor is made of. */
export interface IVillagePalette {
  /** What its lamp posts are made of, below the lantern. */
  readonly lamp_post: BlockType;
  /** What its yards are bounded with. */
  readonly yard_boundary: BlockType;
  /** What its hedges are, along its streets, round its yards and on its square. */
  readonly hedge: BlockType;
  /** What grows in its beds and window boxes. */
  readonly flowers: readonly BlockType[];
  /** What its homes' yards are made of (see `decor/yards/`). */
  readonly yards: IVillageYardPalette;
  /** What its streets and square are made of and planted with. */
  readonly streets: IVillageStreetPalette;
}

export interface IVillageYardPalette {
  /** How many of its front fences, and of its back yards', are its `hedge` instead of `yard_boundary` (a share of 1). */
  readonly front_hedges: number;
  readonly back_hedges: number;
  /** The small trees in its back yards, if any grow there. */
  readonly trees: readonly IVillageYardTree[];
  /** What is grown in its back yards, a kind to a row. */
  readonly crops: readonly BlockType[];
}

export interface IVillageStyle {
  readonly style_id: TVillageStyleId;
  readonly display_name: string;
  /** How many times more (or less) often than its spec says the village builds a prefab; omitted, as often. */
  readonly weights: Readonly<Partial<Record<PrefabId, number>>>;
  readonly palette: IVillagePalette;
}

export const VILLAGE_STYLES: Record<TVillageStyleId, IVillageStyle> = {
  thatch_and_plaster: {
    style_id: "thatch_and_plaster",
    display_name: "Thatch and plaster",
    weights: {
      thatched_cottage: 4,
      cottage: 1.5,
      stone_house: 0.15,
      brick_house: 0.25,
      log_cabin: 0.15,
      cottage_garden: 1.5,
      bakery: 1.5,
      stable: 1.5,
      lumber_yard: 0.5,
    },
    palette: {
      lamp_post: "OAK_FENCE",
      yard_boundary: "WHITE_PICKET_FENCE",
      hedge: "HEDGE",
      flowers: ["ROSE", "DAISY", "LAVENDER"],
      yards: {
        front_hedges: 0.2,
        back_hedges: 0.6,
        trees: [{ log: "CHERRY_LOG", leaves: "CHERRY_LEAVES" }, { log: "WOOD_LOG", leaves: "LEAVES" }],
        crops: ["WHEAT", "PUMPKIN", "BERRY_BUSH", "SUNFLOWER"],
      },
      streets: {
        worn_ground: "DIRT",
        footpath: "DIRT",
        bench: "OAK_STAIRS",
        gate_post: "OAK_FENCE",
        boundary: "HEDGE",
        street_trees: [
          { kind: "oak", variant: "oak", height: [4, 5], weight: 3 },
          { kind: "birch", variant: "birch", height: [7, 7], weight: 2 },
        ],
        square_trees: [
          { kind: "cherry", variant: "cherry", height: [5, 5], weight: 2 },
          { kind: "oak", variant: "bushy_oak", height: [6, 7], weight: 1 },
        ],
        trees: [
          { kind: "oak", variant: "oak", height: [3, 4], weight: 4 },
          { kind: "oak", variant: "bushy_oak", height: [4, 5], weight: 2 },
          { kind: "birch", variant: "birch", height: [5, 6], weight: 2 },
          { kind: "cherry", variant: "cherry", height: [3, 4], weight: 1 },
        ],
      },
    },
  },
  stone_and_brick: {
    style_id: "stone_and_brick",
    display_name: "Stone and brick",
    weights: {
      stone_house: 5,
      brick_house: 4,
      cottage: 0.25,
      thatched_cottage: 0.1,
      log_cabin: 0.1,
      blacksmith: 1.5,
      graveyard: 1.5,
      lumber_yard: 0.5,
    },
    palette: {
      lamp_post: "STONE_BRICKS",
      yard_boundary: "COBBLESTONE",
      hedge: "HEDGE",
      flowers: ["TULIP", "BLUEBELL", "LILY"],
      yards: {
        front_hedges: 0.3,
        back_hedges: 0.4,
        trees: [{ log: "WOOD_LOG", leaves: "LEAVES" }, { log: "BIRCH_LOG", leaves: "BIRCH_LEAVES" }],
        crops: ["WHEAT", "BERRY_BUSH", "PUMPKIN"],
      },
      streets: {
        worn_ground: "COBBLESTONE",
        footpath: "GRAVEL",
        bench: "STONE_STAIRS",
        gate_post: "STONE_BRICKS",
        boundary: "COBBLESTONE",
        street_trees: [
          { kind: "birch", variant: "birch", height: [7, 7], weight: 2 },
          { kind: "oak", variant: "oak", height: [4, 5], weight: 3 },
        ],
        square_trees: [
          { kind: "oak", variant: "bushy_oak", height: [6, 7], weight: 2 },
          { kind: "maple", variant: "maple", height: [6, 6], weight: 1 },
        ],
        trees: [
          { kind: "oak", variant: "oak", height: [3, 4], weight: 3 },
          { kind: "oak", variant: "bushy_oak", height: [4, 5], weight: 2 },
          { kind: "birch", variant: "birch", height: [5, 6], weight: 3 },
          { kind: "maple", variant: "maple", height: [4, 5], weight: 1 },
        ],
      },
    },
  },
  timber_and_log: {
    style_id: "timber_and_log",
    display_name: "Timber and log",
    weights: {
      log_cabin: 5,
      cottage: 1.5,
      thatched_cottage: 0.3,
      stone_house: 0.25,
      brick_house: 0.1,
      townhouse: 0.6,
      storehouse: 1.5,
      lumber_yard: 3,
      orchard: 1.5,
    },
    palette: {
      lamp_post: "WOOD_LOG",
      yard_boundary: "OAK_FENCE",
      hedge: "HEDGE",
      flowers: ["CORNFLOWER", "POPPY", "DANDELION"],
      yards: {
        front_hedges: 0.1,
        back_hedges: 0.6,
        trees: [{ log: "WOOD_LOG", leaves: "LEAVES" }, { log: "MAPLE_LOG", leaves: "MAPLE_LEAVES" }],
        crops: ["PUMPKIN", "WHEAT", "BERRY_BUSH"],
      },
      streets: {
        worn_ground: "DIRT",
        footpath: "DIRT",
        bench: "OAK_STAIRS",
        gate_post: "WOOD_LOG",
        boundary: "OAK_FENCE",
        street_trees: [
          { kind: "birch", variant: "birch", height: [7, 7], weight: 1 },
          { kind: "oak", variant: "oak", height: [4, 5], weight: 1 },
        ],
        square_trees: [
          { kind: "oak", variant: "bushy_oak", height: [6, 7], weight: 1 },
        ],
        trees: [
          { kind: "pine", variant: "pine", height: [5, 6], weight: 4 },
          { kind: "pine", variant: "spruce", height: [8, 10], weight: 2 },
          { kind: "birch", variant: "birch", height: [5, 6], weight: 2 },
          { kind: "oak", variant: "oak", height: [3, 4], weight: 2 },
        ],
      },
    },
  },
};
