// Fair skies: the overworld's open sky — the same colours, light, sun, moon
// and stars, following the world's clock — but the weather never turns:
// clear spells and partly cloudy ones, and no morning mist, so nothing ever
// closes the view in. For the tutorial vale, where a new player finding
// their way should always see where they are going.

import type { IAtmosphereTypeDefinition } from "../AtmosphereType";
import { OVERWORLD_ATMOSPHERE } from "./overworld";

export const FAIR_ATMOSPHERE: IAtmosphereTypeDefinition = {
  id: "fair",
  display_name: "Fair Skies",
  description:
    "The overworld's open sky and day/night cycle, but always fair: clear and partly cloudy spells, with no fog, morning mist, rain or storms to close the view in.",
  daylight_cycle: true,
  look: {
    ...OVERWORLD_ATMOSPHERE.look,
    // The view fog still fades the land into the horizon, but no dawn mist
    // pulls it in
    dawn_mist: 0,
  },
  weather: {
    initial: "clear",
    min_spell_seconds: 120,
    max_spell_seconds: 360,
    transitions: {
      // Mostly clear, with clouds drifting over now and then
      clear: { clear: 2, partly_cloudy: 1 },
      partly_cloudy: { clear: 2, partly_cloudy: 1 },
    },
  },
};
