// bleak.ts — the dead forest: leafless trunks, toadstools and nightshade, the living
// off what comes up in the dark.

import type { IVillageFlora } from "../VillageFlora";

export const BLEAK_FLORA: IVillageFlora = {
  flora_id: "bleak",
  display_name: "Dead woods",
  planting: {
    flowers: ["NIGHTSHADE"],
    crops: ["MUSHROOM", "PUMPKIN"],
    hedges: 0,
    street_trees: [
      { kind: "dead", variant: "dead", height: [4, 6], weight: 1 },
    ],
    square_trees: [
      { kind: "dead", variant: "dead", height: [5, 6], weight: 1 },
    ],
    trees: [
      { kind: "dead", variant: "dead", height: [4, 6], weight: 1 },
    ],
    yard_trees: [],
  },
  builds: {
    orchard: 0, village_green: 0, cottage_garden: 0.2, apiary: 0.3, lily_pond: 0.4, graveyard: 3,
  },
  grounds: {
    growth: { bushes: 0.8, flowers: 0.5, rocks: 1.5 },
    gardens: 0.6,
    undergrowth: ["MUSHROOM", "DEAD_BUSH"],
    bushes: ["DEAD_BUSH"],
    tufts: ["MUSHROOM", "DEAD_BUSH"],
    rocks: ["STONES", "STONES", "MUSHROOM"],
    boulder: "stone",
    bed_soil: "DIRT",
    climber: null,
  },
};
