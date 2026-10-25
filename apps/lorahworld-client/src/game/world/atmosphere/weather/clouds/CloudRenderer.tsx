"use client";

// CloudRenderer.tsx
//
// The clouds: a layer of blocky cloud cells high over the world
// (`cloud-layer.ts`), drawn by a shader on a sphere round the camera in the
// sky layer at `CLOUD_RENDER_ORDER` — over the stars, sun and moon, under
// the world (`cloud-material.ts`). How much of the sky they cover follows
// the atmosphere frame's eased cloud cover (a few fair-weather clouds when
// clear, a solid deck in a storm), and they drift with the wind, read off
// the world's clock (`cloud-drift.ts`), so every player in a world sees the
// same clouds overhead. Their colour follows the light (`cloud-shading.ts`).
// Hidden outright where there is no cloud (a cavern) and under water.

import { useEffect, useMemo, useRef, type ReactElement } from "react";
import { extend, useFrame } from "@react-three/fiber";
import { Mesh, SphereGeometry } from "three";
import { measurePerf } from "@/game/perf/frame-profiler-instance";
import { getCloudCellTexture, getCloudShadowTexture } from "@/game/world/textures/cloud-field-texture";
import { atmosphereFrame } from "../../atmosphere-frame-instance";
import { CLOUD_RENDER_ORDER, SKY_DISTANCE } from "../../sky-layer";
import { getFlashingLightningStrike } from "../lightning/lightning-strike-tracker";
import { getCloudDrift, type ICloudDrift } from "./cloud-drift";
import {
  CLOUD_BASE_HEIGHT,
  CLOUD_CELL_SIZE,
  cloudCoverThreshold,
  MIN_CLOUD_COVER,
  wrapToCloudField,
} from "./cloud-layer";
import { createCloudMaterial } from "./cloud-material";
import { resolveCloudShading, type ICloudShading } from "./cloud-shading";

extend({ Mesh });

function CloudRenderer(): ReactElement {
  const meshRef = useRef<Mesh>(null);
  const geometry = useMemo(() => new SphereGeometry(1, 32, 16), []);
  const material = useMemo(() => createCloudMaterial(getCloudCellTexture(), getCloudShadowTexture()), []);
  const drift = useMemo((): ICloudDrift => ({ x: 0, z: 0 }), []);
  const shading = useMemo(
    (): ICloudShading => ({ top: material.uniforms.uTop.value, bottom: material.uniforms.uBottom.value }),
    [material],
  );
  useEffect(
    () => (): void => {
      // The cloud field's texture is shared and outlives the clouds
      geometry.dispose();
      material.dispose();
    },
    [geometry, material],
  );

  useFrame(({ camera }) => {
    const mesh = meshRef.current;
    if (!mesh) {
      return;
    }
    const frame = atmosphereFrame;
    const opacity: number = frame.cloud_cover >= MIN_CLOUD_COVER ? 1 - frame.sky_occlusion : 0;
    if (opacity <= 0.005) {
      mesh.visible = false;
      return;
    }
    mesh.visible = true;
    measurePerf("weather.clouds", (): void => {
      const u = material.uniforms;
      const { position } = camera;
      getCloudDrift(frame.world_time_ms, frame.world_seed, drift);
      u.uOrigin.value.set(
        wrapToCloudField(position.x - drift.x) / CLOUD_CELL_SIZE,
        wrapToCloudField(position.z - drift.z) / CLOUD_CELL_SIZE,
      );
      u.uHeight.value = (position.y - CLOUD_BASE_HEIGHT) / CLOUD_CELL_SIZE;
      u.uCover.value = cloudCoverThreshold(frame.cloud_cover);
      resolveCloudShading(frame, shading);
      u.uGlowColor.value.copy(frame.dusk_glow);
      u.uGlowStrength.value = frame.dusk_glow_strength;
      u.uSunDirection.value.copy(frame.sun_direction);
      u.uHorizon.value.copy(frame.sky_horizon);
      u.uFogColor.value.copy(frame.fog_color);
      u.uHaze.value = frame.haze;
      u.uFlash.value = frame.lightning_flash;
      const strike =
        frame.lightning_flash > 0.002
          ? getFlashingLightningStrike(frame.world_time_ms, frame.look.lightning_per_minute, frame.world_seed)
          : null;
      if (strike) {
        u.uFlashDirection.value.set(Math.cos(strike.heading), Math.sin(strike.heading));
      }
      u.uFlashFocus.value = strike ? 1 : 0;
      u.uOpacity.value = opacity;
      mesh.position.copy(position);
    });
  });

  return (
    <mesh
      ref={meshRef}
      geometry={geometry}
      material={material}
      scale={SKY_DISTANCE}
      renderOrder={CLOUD_RENDER_ORDER}
      frustumCulled={false}
      visible={false}
    />
  );
}

export { CloudRenderer };
export default CloudRenderer;
