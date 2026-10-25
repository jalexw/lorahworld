// The cavern: a dark cave everywhere — no daylight whatever the world's
// clock reads, dense dark fog, dim light, no weather, and no open sky (no
// sun, moon or stars). For dungeon worlds.

import type { IAtmosphereTypeDefinition } from "../AtmosphereType";

export const CAVERN_ATMOSPHERE: IAtmosphereTypeDefinition = {
  id: "cavern",
  display_name: "Cavern",
  description:
    "A dark cave everywhere: no daylight whatever the world's clock reads, dense dark fog, dim light, and no weather. For dungeon worlds.",
  daylight_cycle: false,
  look: {
    // Never used while daylight_cycle is false, but kept sensible so a
    // future cave with skylights has a day look to blend toward
    sky_day: "#1a1612",
    sky_night: "#050403",
    zenith_day: "#120f0c",
    zenith_night: "#030202",
    dusk_glow: "#1a1612",
    ambient_day: 0.35,
    ambient_night: 0.22,
    directional_day: 0.3,
    directional_night: 0.12,
    fog: { near: 4, far: 28 },
    view_fog: null,
    dawn_mist: 0,
    // Underground: rock overhead, so no sun, moon or stars — even though a
    // cavern sits at its night look around the clock
    sun: false,
    stars: false,
    moon: false,
  },
  weather: {
    initial: "clear",
    min_spell_seconds: 120,
    max_spell_seconds: 360,
    // No transitions: a cavern's weather is fixed
    transitions: {},
  },
};
