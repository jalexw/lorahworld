// temperate.ts — the meadows and green woods (and the spawn town's plaza): each style
// plants the oaks, birches and garden flowers of its own choosing.

import type { IVillageFlora } from "../VillageFlora";

export const TEMPERATE_FLORA: IVillageFlora = {
  flora_id: "temperate",
  display_name: "Green lands",
  grounds: {
    growth: {},
    gardens: 1,
    undergrowth: ["FERN", "BUSH"],
    bushes: ["BUSH", "BUSH", "BERRY_BUSH"],
    tufts: ["TALL_GRASS", "TALL_GRASS"],
    rocks: ["STONES", "STONES", "TALL_GRASS"],
    boulder: "mossy",
    bed_soil: "GRASS_BLOCK",
    climber: "ROSE_TRELLIS",
  },
};
