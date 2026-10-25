"use client";

// TerrainWeatherDriver.tsx
//
// Feeds the weather to the terrain's shared shader uniforms once a frame
// (`world/terrain/terrain-weather-shading.ts`): where the cloud field lies
// as it drifts (the same drift the clouds overhead are drawn with, so each
// shadow sits under its cloud), how much of the sky is clouded, how dark the
// shadows fall, how wet the ground is and the sky its puddles mirror. Draws
// nothing.

import { useEffect, useMemo } from "react";
import { useFrame } from "@react-three/fiber";
import { getCloudShadowTexture } from "@/game/world/textures/cloud-field-texture";
import { terrainWeatherUniforms } from "@/game/world/terrain/terrain-weather-shading";
import { atmosphereFrame } from "../atmosphere-frame-instance";
import { getCloudDrift, type ICloudDrift } from "./clouds/cloud-drift";
import { CLOUD_FIELD_SPAN, cloudCoverThreshold, wrapToCloudField } from "./clouds/cloud-layer";
import { resolveCloudShadowStrength } from "./clouds/cloud-shadow";

function TerrainWeatherDriver(): null {
  const drift = useMemo((): ICloudDrift => ({ x: 0, z: 0 }), []);
  useEffect(() => {
    terrainWeatherUniforms.uWeatherCloudShadowMap.value = getCloudShadowTexture();
    terrainWeatherUniforms.uWeatherCloudShadowScale.value = 1 / CLOUD_FIELD_SPAN;
  }, []);

  useFrame(() => {
    const frame = atmosphereFrame;
    const u = terrainWeatherUniforms;
    getCloudDrift(frame.world_time_ms, frame.world_seed, drift);
    u.uWeatherCloudShadowOrigin.value.set(wrapToCloudField(drift.x), wrapToCloudField(drift.z));
    u.uWeatherCloudShadowCover.value = cloudCoverThreshold(frame.cloud_cover);
    u.uWeatherCloudShadowStrength.value = resolveCloudShadowStrength(frame);
    u.uWeatherWetness.value = frame.wetness;
    u.uWeatherWetSky.value.copy(frame.sky_horizon);
  });
  return null;
}

export { TerrainWeatherDriver };
export default TerrainWeatherDriver;
