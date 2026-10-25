// ambience-silence.ts
//
// The mix of a silent bed — every layer and call at nothing, the low-pass
// wide open — for while the world's clock is not known yet (still
// connecting), so the bed fades out rather than playing a placeholder
// day's breeze over the loading screen. Writes into the mix it is given.
// Pure.

import { MUFFLE_OPEN_HZ } from "../live-audio-api";
import type { IAmbienceMix } from "./ambience-mix";

export function silenceAmbienceMix(mix: IAmbienceMix): IAmbienceMix {
  mix.wind_gain = 0;
  mix.whistle_gain = 0;
  mix.rain_gain = 0;
  mix.surf_gain = 0;
  mix.fire_gain = 0;
  mix.drone_gain = 0;
  mix.rumble_gain = 0;
  mix.muffle_hz = MUFFLE_OPEN_HZ;
  mix.birds = 0;
  mix.crickets = 0;
  mix.crackles = 0;
  mix.drips = 0;
  return mix;
}
