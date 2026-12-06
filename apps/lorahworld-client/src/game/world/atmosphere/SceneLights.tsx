"use client";

// SceneLights.tsx
//
// The scene's lights, driven by the atmosphere frame:
//
// - a hemisphere light, the sky's diffuse light from above and the ground's
//   warm bounce from below (`lights/hemisphere-light.ts`), as strong as the
//   world's atmosphere, weather and clock prescribe, brightened for an
//   instant by a lightning flash;
// - a directional light that follows the sky (`lights/sky-light.ts`): the
//   sun by day — golden low in the sky, white overhead — and the moon by
//   night, silver-blue (red on a blood moon), crossfading through dusk and
//   dawn and never shining from below the horizon. When shadows are on
//   (the game menu's graphics settings, switched by
//   `shaders/ShaderWarmupController.tsx`) it casts them from a shadow camera
//   that follows the camera in whole texels (`lights/shadow-frustum.ts`),
//   faint by moonlight and gone when the light is too dim.
//
// Also publishes them to `sceneLighting` for the materials that light
// themselves (the water). Allocates nothing per frame.

import { useLayoutEffect, useMemo, useRef, type ReactElement } from "react";
import { extend, useFrame } from "@react-three/fiber";
import { Color, DirectionalLight, HemisphereLight, Vector3 } from "three";
import { getAtmosphereTypeDefinition } from "@lorahworld/common/Atmosphere";
import useGraphicsSettingsStore from "@/stores/useGraphicsSettingsStore";
import useAppliedShadowsStore from "@/stores/useAppliedShadowsStore";
import { SHADOW_QUALITY_SETTINGS } from "@/lib/GraphicsSettings";
import { atmosphereFrame } from "./atmosphere-frame-instance";
import { sceneLighting } from "./scene-lighting";
import { createSkyLight, resolveSkyLight, type ISkyLightInputs } from "./lights/sky-light";
import {
  createHemisphereLight,
  getGroundBounce,
  groundBounceColor,
  luminanceOf,
  resolveHemisphereLight,
  type IHemisphereLightInputs,
} from "./lights/hemisphere-light";
import {
  createShadowCameraPlacement,
  placeShadowCamera,
  shadowFocus,
  stepLightDirection,
} from "./lights/shadow-frustum";
import { configureSkyShadow } from "./lights/sky-shadow-config";
import { SHADOW_CASTER_SWEEP_SECONDS, sweepShadowCasters } from "./lights/shadow-casters";
import { SKY_LIGHT_TAG } from "./lights/scene-shadows";

extend({ DirectionalLight, HemisphereLight });

export { LIGHTNING_FLASH_AMBIENT } from "./lights/hemisphere-light";

/** How fast the ground's bounce takes the colour of new ground underfoot (per second). */
export const GROUND_BOUNCE_EASE_PER_SECOND = 1.5 as const satisfies number;

/** How far below the camera the shadows centre when it is off the loaded terrain. */
const OFF_TERRAIN_GROUND_DROP = 2 as const satisfies number;

const SKY_LIGHT_USER_DATA = { [SKY_LIGHT_TAG]: true } as const;

function SceneLights(): ReactElement {
  const hemisphereRef = useRef<HemisphereLight>(null);
  const directionalRef = useRef<DirectionalLight>(null);
  const quality = useGraphicsSettingsStore((store) => store.shadowQuality);
  const state = useMemo(() => {
    const sky = createSkyLight();
    const ground = groundBounceColor(getGroundBounce(null), new Color());
    // The resolvers' inputs, refilled in place every frame (the frame's
    // vectors and colours are themselves updated in place)
    const skyInputs: ISkyLightInputs = {
      sun_direction: atmosphereFrame.sun_direction,
      moon_direction: atmosphereFrame.moon_direction,
      directional_intensity: 0,
      sun_visibility: 0,
      moon_light: 0,
      blood_moon: false,
      has_sun: true,
      has_moon: true,
    };
    const hemisphereInputs: IHemisphereLightInputs = {
      sky_zenith: atmosphereFrame.sky_zenith,
      sky_horizon: atmosphereFrame.sky_horizon,
      daylight: 1,
      ambient_intensity: 0,
      sky_scatter: 0,
      lightning_flash: 0,
      blood_moon_glow: 0,
      ground_color: ground,
    };
    return {
      sky,
      skyInputs,
      hemisphere: createHemisphereLight(),
      hemisphereInputs,
      ground,
      groundTarget: new Color(),
      /** The light's direction as drawn: the sky's, followed in small steps. */
      direction: sky.direction.clone(),
      placement: createShadowCameraPlacement(),
      focus: new Vector3(),
      view: new Vector3(),
      sweepIn: 0,
    };
  }, []);

  // Shadows may already be on (from the last game): start from what the
  // canvas draws. The warm-up controller switches them after this.
  useLayoutEffect(() => {
    if (directionalRef.current) {
      directionalRef.current.castShadow = useAppliedShadowsStore.getState().applied;
    }
  }, []);

  useLayoutEffect(() => {
    if (directionalRef.current) {
      configureSkyShadow(directionalRef.current.shadow, quality);
    }
  }, [quality]);

  useFrame(({ camera }, delta) => {
    const hemisphereLight = hemisphereRef.current;
    const light = directionalRef.current;
    if (!hemisphereLight || !light) {
      return;
    }
    const frame = atmosphereFrame;
    const atmosphere = getAtmosphereTypeDefinition(frame.atmosphere);
    const skyInputs = state.skyInputs;
    skyInputs.directional_intensity = frame.directional_intensity;
    skyInputs.sun_visibility = frame.sun_visibility;
    skyInputs.moon_light = frame.moon_light;
    skyInputs.blood_moon = frame.blood_moon;
    skyInputs.has_sun = atmosphere.look.sun && atmosphere.daylight_cycle;
    skyInputs.has_moon = atmosphere.look.moon;
    const sky = resolveSkyLight(skyInputs, state.sky);

    groundBounceColor(getGroundBounce(frame.camera_ground), state.groundTarget);
    state.ground.lerp(
      state.groundTarget,
      1 - Math.exp(-GROUND_BOUNCE_EASE_PER_SECOND * Math.max(0, delta)),
    );
    const hemisphereInputs = state.hemisphereInputs;
    hemisphereInputs.daylight = frame.daylight;
    hemisphereInputs.ambient_intensity = frame.ambient_intensity;
    hemisphereInputs.sky_scatter = sky.sky_scatter;
    hemisphereInputs.lightning_flash = frame.lightning_flash;
    hemisphereInputs.blood_moon_glow = frame.blood_moon ? frame.moon_light : 0;
    const hemisphere = resolveHemisphereLight(hemisphereInputs, state.hemisphere);
    hemisphereLight.color.copy(hemisphere.sky_color);
    hemisphereLight.groundColor.copy(hemisphere.ground_color);
    hemisphereLight.intensity = hemisphere.intensity;

    // Turned only in small steps, so the shadows hold still between them
    stepLightDirection(state.direction, sky.direction);
    light.color.copy(sky.color);
    light.intensity = sky.intensity;
    light.shadow.intensity = sky.shadow_strength;
    // A shadow map nobody can see is not redrawn
    light.shadow.autoUpdate = sky.shadow_strength > 0;

    // The light (and its shadow camera) stands over the ground ahead of the camera
    const { extent, map_size, characters_cast } = SHADOW_QUALITY_SETTINGS[quality];
    camera.getWorldDirection(state.view);
    const ground_y: number =
      frame.camera_ground !== null
        ? frame.camera_ground_height
        : camera.position.y - OFF_TERRAIN_GROUND_DROP;
    shadowFocus(camera.position, state.view, ground_y, extent, state.focus);
    placeShadowCamera(state.direction, state.focus, extent, map_size, state.placement);
    light.position.copy(state.placement.position);
    light.target.position.copy(state.placement.target);
    light.target.updateMatrixWorld();

    // Characters and mobs come and go: flag their meshes now and then
    if (light.castShadow) {
      state.sweepIn -= delta;
      if (state.sweepIn <= 0) {
        state.sweepIn = SHADOW_CASTER_SWEEP_SECONDS;
        sweepShadowCasters(characters_cast);
      }
    }

    sceneLighting.ambient = hemisphere.intensity;
    sceneLighting.directional = sky.intensity * luminanceOf(sky.color);
    sceneLighting.light_direction.copy(state.direction);
    sceneLighting.light_color.copy(sky.color);
    sceneLighting.sky.copy(frame.sky_horizon);
    sceneLighting.shadow_strength = sky.shadow_strength;
  });

  return (
    <>
      <hemisphereLight ref={hemisphereRef} intensity={atmosphereFrame.ambient_intensity} />
      <directionalLight
        ref={directionalRef}
        intensity={atmosphereFrame.directional_intensity}
        userData={SKY_LIGHT_USER_DATA}
      />
    </>
  );
}

export { SceneLights };
export default SceneLights;
