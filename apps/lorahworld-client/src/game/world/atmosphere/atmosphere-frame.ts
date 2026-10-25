// atmosphere-frame.ts
//
// The atmosphere as it is this frame, in one shared, mutable object: the
// world's clock (smoothed between timeSyncs), the sun's and moon's places,
// the eased sky colors, fog, light, clouds, precipitation, wind and
// lightning, and what the camera is over (its ground, whether it is under
// water or under a roof). `WorldAtmosphere` writes it every frame
// (`advance-atmosphere-frame.ts`, at `ATMOSPHERE_FRAME_PRIORITY`, before the
// renderers run) and everything that follows the sky reads it — the sky
// dome, sun, moon and stars, the clouds and the rain, the lights, the birds
// and the fireflies, the ambience — instead of each re-deriving it from the
// timeSync store. Like `sceneLighting`, it is a plain module-level object:
// reading it costs nothing and never re-renders React.
//
// Every number is eased (weather changes and world swaps fade) unless noted.

import { Color, Vector3 } from "three";
import type { AtmosphereTypeId, IResolvedAtmosphereLook, WeatherCondition } from "@lorahworld/common/Atmosphere";
import type { TerrainType } from "@lorahworld/common/Terrain";
import type { WorldId } from "@lorahworld/common/WorldDefinition";
import type { IWind } from "./wind";

export interface IAtmosphereFrame {
  /** The world the frame was resolved for (null while connecting). */
  world: WorldId | null;
  /** A stable seed for the world (hash of its id) for seeded cosmetic effects. */
  world_seed: number;
  atmosphere: AtmosphereTypeId;
  weather: WeatherCondition;
  /** Whether the world's clock is known yet (false on the connecting placeholder). */
  has_world_clock: boolean;
  /**
   * The world's clock in ms since its epoch: the latest timeSync's, carried
   * forward smoothly between syncs and never stepping backward by a little
   * (an admin's `/time` jump or a world swap resets it). Not eased.
   */
  world_time_ms: number;
  /** Real milliseconds per in-game day. */
  day_length_ms: number;
  /** Time-of-day phase: 0 sunrise, 0.25 noon, 0.5 sunset, 0.75 midnight. Not eased. */
  phase: number;
  /** Daylight factor in [0, 1] after the atmosphere's rule. Not eased. */
  daylight: number;
  /** The look resolved this frame — the targets everything below eases toward. */
  look: IResolvedAtmosphereLook;

  /** Unit vector toward the sun (+x east, -z north, +y up). Not eased. */
  readonly sun_direction: Vector3;
  /** Unit vector toward the moon. Not eased. */
  readonly moon_direction: Vector3;
  /** The moon's cycle phase in [0, 1): 0 new, 0.5 full. Not eased. */
  moon_cycle_phase: number;
  /** The lit share of the moon's disc in [0, 1]. Not eased. */
  moon_illumination: number;
  /** Whether tonight's moon is a blood moon (see `isBloodMoon`). Not eased. */
  blood_moon: boolean;

  sun_visibility: number;
  star_visibility: number;
  moon_visibility: number;
  /** Moonlight on the world, in [0, 1] (a clear night under a full moon is 1). */
  moon_light: number;

  /** The sky at the horizon (after the ground's mood), in three's linear working space. */
  readonly sky_horizon: Color;
  /** The sky overhead. */
  readonly sky_zenith: Color;
  /** The dusk glow's color, and how strongly it shows in [0, 1]. */
  readonly dusk_glow: Color;
  dusk_glow_strength: number;
  overcast: number;

  /** Distance fog this frame, in world units, and its color (the scene's fog). */
  fog_near: number;
  fog_far: number;
  readonly fog_color: Color;
  /**
   * How much the sky is washed out toward the fog color, in [0, 1]: a little
   * in rain, mostly in fog, wholly under water. Sky renderers fade by it.
   */
  haze: number;
  /** The morning mist's share in [0, 1]. */
  mist: number;
  /** How far the client sees: the streamed world's radius in world units. Not eased. */
  view_distance: number;

  ambient_intensity: number;
  directional_intensity: number;

  /** Clouds drawn over the open sky, in [0, 1]. */
  cloud_cover: number;
  /** Precipitation in [0, ~1.6]: 0 dry, 1 ordinary rain, more in a storm. */
  precipitation: number;
  /** The share of it falling as snow at the camera, in [0, 1]. */
  snow: number;
  /**
   * How wet the world looks, in [0, 1]: soaks up over some seconds of rain
   * and dries out slowly after it (snow does not wet it). For darkening and
   * glossing the ground and blocks.
   */
  wetness: number;
  /** The wind now (its strength eased; heading and gusts from the clock). */
  readonly wind: IWind;
  /** Lightning strikes per minute (eased toward the weather's). */
  lightning_per_minute: number;
  /** How bright lightning is lighting the sky this instant, in [0, 1]. Not eased. */
  lightning_flash: number;

  /** Where the camera is this frame (last frame's camera, a frame behind at most). */
  readonly camera_position: Vector3;
  /** The ground material under the camera, or null off the loaded terrain. Not eased. */
  camera_ground: TerrainType | null;
  /** The terrain's surface height under the camera. Not eased. */
  camera_ground_height: number;
  /** Whether the camera is under open water. Not eased. */
  underwater: boolean;
  /**
   * How much of the sky the camera cannot see, in [0, 1] — under water.
   * Sky renderers multiply their visibility by (1 - this).
   */
  sky_occlusion: number;
  /**
   * Whether solid blocks overhead shelter the camera from the sky (a roof, a
   * cave — leaves let the rain through): written by the shelter probe
   * (`shelter/ShelterProbe.tsx`, mounted by `WorldRenderer`); rain, its
   * splashes and its sound stop under it. Not eased.
   */
  sheltered: boolean;
  /** Seconds since the render loop started (three's clock), for animation. */
  elapsed: number;
}

export function createWind(): IWind {
  return { x: 1, z: 0, heading: 0, strength: 0, gust: 0, speed: 0 };
}
