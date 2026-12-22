// autumn.ts — the turned woods: maples and aspens, the odd dark pine, and a late
// harvest of pumpkins.

import type { IVillageFlora } from "../VillageFlora";

export const AUTUMN_FLORA: IVillageFlora = {
  flora_id: "autumn",
  display_name: "Autumn woods",
  planting: {
    flowers: ["CORNFLOWER", "DANDELION", "SUNFLOWER"],
    crops: ["PUMPKIN", "WHEAT", "PUMPKIN", "BERRY_BUSH"],
    hedges: 0.5,
    street_trees: [
      { kind: "aspen", variant: "aspen", height: [7, 7], weight: 2 },
      { kind: "maple", variant: "maple", height: [6, 6], weight: 1 },
    ],
    square_trees: [
      { kind: "maple", variant: "maple", height: [6, 7], weight: 2 },
      { kind: "maple", variant: "great_maple", height: [7, 7], weight: 1 },
    ],
    trees: [
      { kind: "maple", variant: "maple", height: [4, 5], weight: 3 },
      { kind: "aspen", variant: "aspen", height: [6, 7], weight: 2 },
      { kind: "pine", variant: "pine", height: [5, 6], weight: 1 },
    ],
    yard_trees: [{ log: "MAPLE_LOG", leaves: "MAPLE_LEAVES" }, { log: "ASPEN_LOG", leaves: "ASPEN_LEAVES" }],
  },
  grounds: {
    growth: { flowers: 0.7 },
    gardens: 1,
    undergrowth: ["FERN", "MUSHROOM", "BUSH"],
    bushes: ["BUSH", "BUSH", "BERRY_BUSH"],
    tufts: ["TALL_GRASS", "TALL_GRASS", "MUSHROOM"],
    rocks: ["STONES", "STONES", "MUSHROOM"],
    boulder: "mossy",
    bed_soil: "GRASS_BLOCK",
    climber: "ROSE_TRELLIS",
  },
};
