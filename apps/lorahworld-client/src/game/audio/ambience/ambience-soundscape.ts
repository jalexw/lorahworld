// ambience-soundscape.ts
//
// One frame of the soundscape. The bed is built once the audio is running;
// then every frame: probe the world round the listener on a throttle (the
// open water near by, the nearest campfire and fountain), fill the mixer's inputs from
// the atmosphere frame, glide the bed to the mix, roll each kind of
// occasional call's countdown and play the calls that fall due, and hand
// out the thunder of strikes the sky is about to flash (scheduled ahead on
// the audio clock). Until the world's clock is known (still connecting) the
// bed stays silent. No allocation per frame beyond the calls and thunder it
// plays. Pure over the structural Web Audio slice and an injected world
// probe, so tests drive it with a recording fake.

import type { TWaterLevelSampler } from "@lorahworld/common/TerrainGeometry";
import type { IAtmosphereFrame } from "@/game/world/atmosphere/atmosphere-frame";
import type { ILiveAudioOutput } from "../live-audio-api";
import { applyAmbienceMix, createAmbienceBed, type IAmbienceBed } from "./ambience-bed";
import { playAmbientCall, playThunder, type IAmbienceListener } from "./ambience-call-playback";
import { createAmbienceInputs, createAmbienceMix, resolveAmbienceMix, type IAmbienceInputs, type IAmbienceMix } from "./ambience-mix";
import { silenceAmbienceMix } from "./ambience-silence";
import { advanceAmbientCallTimer, AMBIENT_CALL_KINDS, createAmbientCallTimers, type TAmbientCallTimers } from "./ambient-call-timers";
import { campfireProximity, fountainProximity } from "./campfire-proximity";
import { createNearbyWater, measureNearbyWater, type INearbyWater } from "./nearby-water";
import { collectThunderStrikes, createThunderTracker, type IThunderTracker } from "./thunder/thunder-schedule";

/** How often the world round the listener is probed, in seconds. */
export const AMBIENCE_PROBE_SECONDS = 0.5 as const satisfies number;

/** What the soundscape reads off the atmosphere frame. */
export type AmbienceFrameView = Readonly<
  Pick<
    IAtmosphereFrame,
    | "world"
    | "world_seed"
    | "atmosphere"
    | "weather"
    | "has_world_clock"
    | "world_time_ms"
    | "daylight"
    | "phase"
    | "precipitation"
    | "snow"
    | "sheltered"
    | "underwater"
    | "camera_ground"
    | "camera_ground_height"
    | "lightning_per_minute"
    | "elapsed"
  > & {
    wind: Readonly<Pick<IAtmosphereFrame["wind"], "speed" | "gust">>;
    look: Readonly<Pick<IAtmosphereFrame["look"], "lightning_per_minute">>;
  }
>;

/** The world round the listener, as the soundscape asks after it. */
export interface IAmbienceWorldProbe {
  /** The loaded open water. */
  waterSampler(): TWaterLevelSampler;
  /** The nearest loaded campfire, written into `out`; false when none is loaded. */
  nearestCampfire(x: number, y: number, z: number, out: { x: number; y: number; z: number }): boolean;
  /** The nearest loaded fountain, written into `out`; false when none is loaded. */
  nearestFountain(x: number, y: number, z: number, out: { x: number; y: number; z: number }): boolean;
}

export interface IAmbienceSoundscape {
  output: ILiveAudioOutput;
  bed: IAmbienceBed;
  inputs: IAmbienceInputs;
  mix: IAmbienceMix;
  water: INearbyWater;
  campfire: { present: boolean; x: number; y: number; z: number };
  fountain: { present: boolean; x: number; y: number; z: number };
  probe_in: number;
  timers: TAmbientCallTimers;
  thunder: IThunderTracker;
  random: () => number;
}

export function createAmbienceSoundscape(
  output: ILiveAudioOutput,
  random: () => number = Math.random,
): IAmbienceSoundscape {
  return {
    output,
    bed: createAmbienceBed(output),
    inputs: createAmbienceInputs(),
    mix: createAmbienceMix(),
    water: createNearbyWater(),
    campfire: { present: false, x: 0, y: 0, z: 0 },
    fountain: { present: false, x: 0, y: 0, z: 0 },
    probe_in: 0,
    timers: createAmbientCallTimers(),
    thunder: createThunderTracker(),
    random,
  };
}

function fillInputs(scape: IAmbienceSoundscape, frame: AmbienceFrameView, listener: IAmbienceListener): void {
  const inputs = scape.inputs;
  const fire = scape.campfire;
  const fountain = scape.fountain;
  inputs.atmosphere = frame.atmosphere;
  inputs.weather = frame.weather;
  inputs.daylight = frame.daylight;
  inputs.phase = frame.phase;
  inputs.precipitation = frame.precipitation;
  inputs.snow = frame.snow;
  inputs.wind_speed = frame.wind.speed;
  inputs.wind_gust = frame.wind.gust;
  inputs.sheltered = frame.sheltered;
  inputs.underwater = frame.underwater;
  inputs.near_water = scape.water.near;
  inputs.water_expanse = scape.water.expanse;
  inputs.campfire = fire.present
    ? campfireProximity(Math.hypot(fire.x - listener.x, fire.y - listener.y, fire.z - listener.z))
    : 0;
  inputs.fountain = fountain.present
    ? fountainProximity(Math.hypot(fountain.x - listener.x, fountain.y - listener.y, fountain.z - listener.z))
    : 0;
  inputs.ground = frame.camera_ground;
  inputs.ground_height = frame.camera_ground_height;
  inputs.time = frame.elapsed;
}

/** Advance the soundscape by one frame (`delta` seconds). */
export function stepAmbienceSoundscape(
  scape: IAmbienceSoundscape,
  frame: AmbienceFrameView,
  listener: IAmbienceListener,
  probe: IAmbienceWorldProbe,
  delta: number,
): void {
  const now: number = scape.output.context.currentTime;
  scape.probe_in -= delta;
  if (scape.probe_in <= 0) {
    scape.probe_in = AMBIENCE_PROBE_SECONDS;
    measureNearbyWater(probe.waterSampler(), listener.x, listener.y, listener.z, scape.water);
    scape.campfire.present = probe.nearestCampfire(listener.x, listener.y, listener.z, scape.campfire);
    scape.fountain.present = probe.nearestFountain(listener.x, listener.y, listener.z, scape.fountain);
  }

  if (!frame.has_world_clock) {
    applyAmbienceMix(scape.bed, silenceAmbienceMix(scape.mix), now);
    return;
  }
  fillInputs(scape, frame, listener);
  resolveAmbienceMix(scape.inputs, scape.mix);
  applyAmbienceMix(scape.bed, scape.mix, now);

  for (let i = 0; i < AMBIENT_CALL_KINDS.length; i++) {
    const kind = AMBIENT_CALL_KINDS[i]!;
    const density: number = scape.mix[kind];
    if (advanceAmbientCallTimer(scape.timers, kind, density, delta, scape.random)) {
      playAmbientCall(scape.output, scape.bed, kind, density, listener, scape.campfire, scape.random);
    }
  }

  const rate: number = frame.look.lightning_per_minute;
  const strikes = collectThunderStrikes(scape.thunder, frame.world, frame.world_time_ms, rate, frame.world_seed);
  if (strikes.length > 0) {
    // The storm easing in or out softens the thunder as it does the flash
    const fade: number = rate > 0 ? Math.min(1, frame.lightning_per_minute / rate) : 0;
    for (const strike of strikes) {
      playThunder(scape.output, scape.bed, strike, frame.world_time_ms, now, fade, listener, scape.random);
    }
  }
}
