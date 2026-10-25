// The overworld: an open sky following the world's clock — a deep blue
// overhead paling to the horizon by day, a warm glow round the sun as it
// rises and sets, near-black at night with the moon and stars out — fog
// that closes in just before the streamed world runs out (and thickens into
// a morning mist at dawn), and weather rolling through clear, cloudy, foggy,
// rainy and stormy spells.

import type { IAtmosphereTypeDefinition } from "../AtmosphereType";

export const OVERWORLD_ATMOSPHERE: IAtmosphereTypeDefinition = {
  id: "overworld",
  display_name: "Overworld",
  description:
    "Open sky that follows the world's day/night cycle, with the moon and stars at night and clear, cloudy, foggy, rainy and stormy weather rolling through.",
  daylight_cycle: true,
  look: {
    sky_day: "#87ceeb",
    sky_night: "#04060f",
    zenith_day: "#3d7ad6",
    zenith_night: "#010209",
    dusk_glow: "#ff8a4c",
    ambient_day: 0.8,
    ambient_night: 0.15,
    directional_day: 1,
    directional_night: 0.08,
    fog: null,
    view_fog: { near_fraction: 0.5, far_fraction: 0.95 },
    dawn_mist: 0.55,
    sun: true,
    stars: true,
    moon: true,
  },
  weather: {
    initial: "clear",
    min_spell_seconds: 120,
    max_spell_seconds: 360,
    transitions: {
      // Clear skies mostly stay clear; when they turn it is to cloud first,
      // now and then to a still fog
      clear: { clear: 3, cloudy: 2, fog: 1 },
      // Cloud either breaks up, settles into fog or opens into rain
      cloudy: { clear: 2, cloudy: 1, fog: 1, rain: 2 },
      // Fog lifts, to clear sky or to cloud
      fog: { clear: 2, cloudy: 2 },
      // Rain eases back to cloud (never straight to clear), or builds into a storm
      rain: { cloudy: 3, rain: 1, storm: 1 },
      // A storm always blows itself out into rain
      storm: { rain: 3, storm: 1 },
    },
  },
};
