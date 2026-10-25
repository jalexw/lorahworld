// atmosphere-frame-instance.ts
//
// The one atmosphere frame the game shares (see `atmosphere-frame.ts`), and
// how a fresh one starts: the clear overworld day the scene shows while
// connecting.

import { Color, SRGBColorSpace, Vector3 } from "three";
import {
  DEFAULT_ATMOSPHERE_TYPE_ID,
  resolveAtmosphereLook,
  type IResolvedAtmosphereLook,
} from "@lorahworld/common/Atmosphere";
import { NOON_PHASE } from "@lorahworld/common/WorldTime";
import { DefaultChunkRenderDistance, DefaultChunkSize } from "@lorahworld/common/LorahworldServerConfig";
import { createWind, type IAtmosphereFrame } from "./atmosphere-frame";
import { getSunDirection } from "./celestial-sphere";

/** Where fog is parked while an atmosphere has none, so it fades out rather than vanishing. */
export const NO_FOG_NEAR = 400 as const satisfies number;
export const NO_FOG_FAR = 1000 as const satisfies number;

/** The view distance assumed until the client's own is known. */
export const DEFAULT_VIEW_DISTANCE: number = DefaultChunkRenderDistance * DefaultChunkSize;

/** The look shown before the world's first timeSync arrives: a clear overworld noon. */
export function resolveConnectingLook(view_distance: number = DEFAULT_VIEW_DISTANCE): IResolvedAtmosphereLook {
  return resolveAtmosphereLook({
    atmosphere: DEFAULT_ATMOSPHERE_TYPE_ID,
    weather: "clear",
    daylight: 1,
    view_distance,
  });
}

function srgb(rgb: readonly [number, number, number]): Color {
  return new Color().setRGB(rgb[0], rgb[1], rgb[2], SRGBColorSpace);
}

/** A fresh frame on the connecting look. */
export function createAtmosphereFrame(): IAtmosphereFrame {
  const look = resolveConnectingLook();
  return {
    world: null,
    world_seed: 0,
    atmosphere: DEFAULT_ATMOSPHERE_TYPE_ID,
    weather: "clear",
    has_world_clock: false,
    world_time_ms: 0,
    day_length_ms: 1,
    phase: NOON_PHASE,
    daylight: look.daylight,
    look,
    sun_direction: new Vector3(...getSunDirection(NOON_PHASE)),
    moon_direction: new Vector3(0, -1, 0),
    moon_cycle_phase: 0,
    moon_illumination: 0,
    blood_moon: false,
    sun_visibility: look.sun_visibility,
    star_visibility: look.star_visibility,
    moon_visibility: 0,
    moon_light: 0,
    sky_horizon: srgb(look.sky),
    sky_zenith: srgb(look.zenith),
    dusk_glow: srgb(look.dusk_glow),
    dusk_glow_strength: 0,
    overcast: 0,
    fog_near: look.fog?.near ?? NO_FOG_NEAR,
    fog_far: look.fog?.far ?? NO_FOG_FAR,
    fog_color: srgb(look.sky),
    haze: 0,
    mist: 0,
    view_distance: DEFAULT_VIEW_DISTANCE,
    ambient_intensity: look.ambient_intensity,
    directional_intensity: look.directional_intensity,
    cloud_cover: look.cloud_cover,
    precipitation: 0,
    snow: 0,
    wetness: 0,
    wind: createWind(),
    lightning_per_minute: 0,
    lightning_flash: 0,
    camera_position: new Vector3(),
    camera_ground: null,
    camera_ground_height: 0,
    underwater: false,
    sky_occlusion: 0,
    sheltered: false,
    elapsed: 0,
  };
}

/** The atmosphere this frame, written by `WorldAtmosphere` and read by everything in the sky. */
export const atmosphereFrame: IAtmosphereFrame = createAtmosphereFrame();
