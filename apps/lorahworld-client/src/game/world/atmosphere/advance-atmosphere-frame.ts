// advance-atmosphere-frame.ts
//
// One frame of the atmosphere: read the latest timeSync (or the connecting
// placeholder), resolve the look the registry prescribes for the world's
// clock, weather and the client's view distance, and ease the shared frame
// toward it — then fold in what the camera is over: the ground's mood tints
// the horizon and thickens the fog, snowy ground turns rain to snow, and
// open water closes the fog right in. Mutates the frame it is given; pure
// otherwise (no renderer, no stores), so it is unit-testable.

import { Color, SRGBColorSpace } from "three";
import {
  DEFAULT_ATMOSPHERE_TYPE_ID,
  getMoonCyclePhase,
  getMoonIllumination,
  isBloodMoon,
  resolveAtmosphereLook,
  type IResolvedAtmosphereLook,
} from "@lorahworld/common/Atmosphere";
import { getDaylightFactor, getWorldTimeOfDayPhase, NOON_PHASE } from "@lorahworld/common/WorldTime";
import type { WorldTimeSyncEvent } from "@lorahworld/common/SocketEvents";
import type { TerrainType } from "@lorahworld/common/Terrain";
import type { WorldId } from "@lorahworld/common/WorldDefinition";
import type { IAtmosphereFrame } from "./atmosphere-frame";
import { NO_FOG_FAR, NO_FOG_NEAR, resolveConnectingLook } from "./atmosphere-frame-instance";
import { atmosphereBlendFactor, moveToward } from "./atmosphere-easing";
import { worldSeed } from "./atmosphere-hash";
import { getMoonDirection, getSunDirection } from "./celestial-sphere";
import { getGroundMood } from "./ground-mood";
import { getLightningFlash } from "./lightning";
import { resolveSnowFraction } from "./snow-fraction";
import { resolveWind } from "./wind";
import { createWorldClockTracker, smoothWorldClock, type IWorldClockTracker } from "./world-clock-smoothing";

/** How fast the ground's mood, the snow and the plunge under water ease (per second). */
export const GROUND_MOOD_EASE_PER_SECOND = 0.6 as const satisfies number;
export const SNOW_EASE_PER_SECOND = 0.5 as const satisfies number;
export const UNDERWATER_EASE_PER_SECOND = 8 as const satisfies number;
/** How fast the world soaks up rain, and dries out after it (per second). */
export const WETTING_PER_SECOND = 0.08 as const satisfies number;
export const DRYING_PER_SECOND = 0.015 as const satisfies number;

/** The fog under open water, and its color by day (it darkens toward night). */
export const UNDERWATER_FOG_NEAR = 0.5 as const satisfies number;
export const UNDERWATER_FOG_FAR = 9 as const satisfies number;
export const UNDERWATER_FOG_COLOR = "#1d5868" as const satisfies string;

export interface IAtmosphereFrameInputs {
  world: WorldId | null;
  /** The world's latest timeSync, or null before the first. */
  time_sync: WorldTimeSyncEvent | null;
  /** The streamed world's radius in world units. */
  view_distance: number;
  camera_ground: TerrainType | null;
  camera_ground_height: number;
  underwater: boolean;
  /** Seconds since the last frame, and since the render loop began. */
  delta: number;
  elapsed: number;
}

/** Eased state the frame does not expose: the world clock, the ground's mood, the plunge. */
export interface IAtmosphereFrameState {
  clock: IWorldClockTracker;
  readonly mood_color: Color;
  mood_strength: number;
  mood_fog_scale: number;
  underwater_blend: number;
  /** The fog before the plunge under water. */
  base_fog_near: number;
  base_fog_far: number;
}

export function createAtmosphereFrameState(frame: IAtmosphereFrame): IAtmosphereFrameState {
  return {
    clock: createWorldClockTracker(),
    mood_color: new Color("#ffffff"),
    mood_strength: 0,
    mood_fog_scale: 1,
    underwater_blend: 0,
    base_fog_near: frame.fog_near,
    base_fog_far: frame.fog_far,
  };
}

function easeFor(delta: number, per_second: number): number {
  return 1 - Math.exp(-per_second * Math.max(0, delta));
}

const target = new Color();
const underwaterColor = new Color();

function resolveFrameLook(
  frame: IAtmosphereFrame,
  time_sync: WorldTimeSyncEvent | null,
  view_distance: number,
): IResolvedAtmosphereLook {
  if (!time_sync) {
    return resolveConnectingLook(view_distance);
  }
  return resolveAtmosphereLook({
    atmosphere: time_sync.atmosphere,
    weather: time_sync.weather,
    daylight: getDaylightFactor(frame.phase),
    phase: frame.phase,
    moon_cycle_phase: frame.moon_cycle_phase,
    view_distance,
  });
}

/** Advance the shared frame by one render frame. */
export function advanceAtmosphereFrame(
  frame: IAtmosphereFrame,
  state: IAtmosphereFrameState,
  inputs: IAtmosphereFrameInputs,
): void {
  const { time_sync, delta } = inputs;
  if (inputs.world !== frame.world) {
    frame.world = inputs.world;
    frame.world_seed = inputs.world ? worldSeed(inputs.world) : 0;
    state.clock = createWorldClockTracker();
  }
  // The first look from the world's clock replaces the connecting one outright
  const t: number = atmosphereBlendFactor(delta, time_sync !== null && !frame.has_world_clock);
  frame.has_world_clock = time_sync !== null;
  frame.elapsed = inputs.elapsed;
  frame.view_distance = inputs.view_distance;

  if (time_sync) {
    frame.world_time_ms = smoothWorldClock(state.clock, time_sync.world_time, inputs.elapsed);
    frame.day_length_ms = time_sync.day_length;
    frame.phase = getWorldTimeOfDayPhase(frame.world_time_ms, time_sync.day_length);
    frame.moon_cycle_phase = getMoonCyclePhase(frame.world_time_ms, time_sync.day_length);
    frame.blood_moon = isBloodMoon(frame.world_time_ms, time_sync.day_length);
  } else {
    frame.phase = NOON_PHASE;
    frame.moon_cycle_phase = 0;
    frame.blood_moon = false;
  }
  frame.atmosphere = time_sync?.atmosphere ?? DEFAULT_ATMOSPHERE_TYPE_ID;
  frame.weather = time_sync?.weather ?? "clear";
  frame.moon_illumination = getMoonIllumination(frame.moon_cycle_phase);
  const look: IResolvedAtmosphereLook = resolveFrameLook(frame, time_sync, inputs.view_distance);
  frame.look = look;
  frame.daylight = look.daylight;
  frame.sun_direction.set(...getSunDirection(frame.phase));
  frame.moon_direction.set(...getMoonDirection(frame.phase, frame.moon_cycle_phase));

  frame.sun_visibility = moveToward(frame.sun_visibility, look.sun_visibility, t);
  frame.star_visibility = moveToward(frame.star_visibility, look.star_visibility, t);
  frame.moon_visibility = moveToward(frame.moon_visibility, look.moon_visibility, t);
  frame.moon_light = moveToward(frame.moon_light, look.moon_light, t);
  frame.overcast = moveToward(frame.overcast, look.overcast, t);
  frame.cloud_cover = moveToward(frame.cloud_cover, look.cloud_cover, t);
  frame.precipitation = moveToward(frame.precipitation, look.precipitation_intensity, t);
  frame.ambient_intensity = moveToward(frame.ambient_intensity, look.ambient_intensity, t);
  frame.directional_intensity = moveToward(frame.directional_intensity, look.directional_intensity, t);
  frame.lightning_per_minute = moveToward(frame.lightning_per_minute, look.lightning_per_minute, t);
  frame.mist = moveToward(frame.mist, look.mist, t);
  frame.dusk_glow_strength = moveToward(frame.dusk_glow_strength, look.dusk_glow_strength, t);
  frame.sky_zenith.lerp(target.setRGB(...look.zenith, SRGBColorSpace), t);
  frame.dusk_glow.lerp(target.setRGB(...look.dusk_glow, SRGBColorSpace), t);

  // The ground under the camera: its mood, and whether it snows here
  frame.camera_ground = inputs.camera_ground;
  frame.camera_ground_height = inputs.camera_ground_height;
  frame.underwater = inputs.underwater;
  const moodT: number = easeFor(delta, GROUND_MOOD_EASE_PER_SECOND);
  const mood = getGroundMood(time_sync ? inputs.camera_ground : null);
  state.mood_color.lerp(target.set(mood.tint), moodT);
  state.mood_strength = moveToward(state.mood_strength, mood.strength, moodT);
  state.mood_fog_scale = moveToward(state.mood_fog_scale, mood.fog_scale, moodT);
  frame.snow = moveToward(
    frame.snow,
    resolveSnowFraction(inputs.camera_ground, inputs.camera_ground_height),
    easeFor(delta, SNOW_EASE_PER_SECOND),
  );

  const soak: number = Math.min(1, frame.precipitation) * (1 - frame.snow);
  frame.wetness = moveToward(
    frame.wetness,
    soak,
    easeFor(delta, soak > frame.wetness ? WETTING_PER_SECOND : DRYING_PER_SECOND),
  );

  target.setRGB(...look.sky, SRGBColorSpace).lerp(state.mood_color, state.mood_strength);
  frame.sky_horizon.lerp(target, t);
  state.base_fog_near = moveToward(state.base_fog_near, (look.fog?.near ?? NO_FOG_NEAR) * state.mood_fog_scale, t);
  state.base_fog_far = moveToward(state.base_fog_far, (look.fog?.far ?? NO_FOG_FAR) * state.mood_fog_scale, t);

  // Under water the fog closes right in and the sky is lost
  state.underwater_blend = moveToward(
    state.underwater_blend,
    inputs.underwater ? 1 : 0,
    easeFor(delta, UNDERWATER_EASE_PER_SECOND),
  );
  const plunge: number = state.underwater_blend;
  frame.fog_near = moveToward(state.base_fog_near, UNDERWATER_FOG_NEAR, plunge);
  frame.fog_far = moveToward(state.base_fog_far, UNDERWATER_FOG_FAR, plunge);
  underwaterColor.set(UNDERWATER_FOG_COLOR).multiplyScalar(0.25 + 0.75 * frame.daylight);
  frame.fog_color.copy(frame.sky_horizon).lerp(underwaterColor, plunge);
  frame.sky_occlusion = plunge;
  const view: number = Math.max(1, inputs.view_distance);
  const veil: number = Math.min(1, Math.max(0, 1 - state.base_fog_far / view));
  const weatherHaze: number = Math.min(1, Math.max(0, (veil - 0.1) / 0.8));
  frame.haze = Math.max(plunge, weatherHaze * weatherHaze * (3 - 2 * weatherHaze));

  resolveWind(
    frame.world_time_ms,
    moveToward(frame.wind.strength, look.wind_strength, t),
    frame.world_seed,
    frame.wind,
  );
  frame.lightning_flash =
    look.lightning_per_minute > 0
      ? getLightningFlash(frame.world_time_ms, look.lightning_per_minute, frame.world_seed) *
        Math.min(1, frame.lightning_per_minute / look.lightning_per_minute)
      : 0;
}
