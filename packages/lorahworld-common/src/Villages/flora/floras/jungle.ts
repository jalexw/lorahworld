// jungle.ts — the jungle, held back only so far: tall trees, ferns and orchids, thicker
// than anywhere else.

import type { IVillageFlora } from "../VillageFlora";

export const JUNGLE_FLORA: IVillageFlora = {
  flora_id: "jungle",
  display_name: "Jungle",
  planting: {
    flowers: ["ORCHID", "TULIP", "FLOWER"],
    crops: ["BERRY_BUSH", "PUMPKIN", "WHEAT"],
    hedges: 1,
    street_trees: [
      { kind: "jungle", variant: "jungle", height: [6, 6], weight: 1 },
    ],
    square_trees: [
      { kind: "jungle", variant: "jungle", height: [6, 7], weight: 1 },
    ],
    trees: [
      { kind: "jungle", variant: "jungle", height: [5, 7], weight: 1 },
    ],
    yard_trees: [{ log: "JUNGLE_LOG", leaves: "JUNGLE_LEAVES" }],
  },
  grounds: {
    growth: { tree: 1.3, copse: 1.8, bushes: 1.5 },
    gardens: 1,
    undergrowth: ["FERN", "FERN", "BUSH"],
    bushes: ["BUSH", "BUSH", "FERN", "BERRY_BUSH"],
    tufts: ["TALL_GRASS", "FERN"],
    rocks: ["STONES", "FERN"],
    boulder: "mossy",
    bed_soil: "GRASS_BLOCK",
    climber: "ROSE_TRELLIS",
  },
};
