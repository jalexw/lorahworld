"use client";

// RainSplashes.tsx
//
// Raindrops splashing on the ground, the rooftops and the tops of blocks
// around the camera while it rains (`rain-splashes.ts`): one instanced
// mesh of little crowns of spray, hidden — and costing nothing — while it
// is dry or snowing, the camera is under cover (`atmosphereFrame.sheltered`)
// or under water. Lit like the splash droplets and drawn with the same
// material settings, so it shares their compiled program. Mounted once by
// `WaterEffects`.

import { useMemo, useRef, type ReactElement } from "react";
import { useFrame } from "@react-three/fiber";
import { BoxGeometry, Color, DynamicDrawUsage, InstancedMesh, MeshStandardMaterial } from "three";
import type { TGroundHeightSampler, TWaterLevelSampler } from "@lorahworld/common/TerrainGeometry";
import { measurePerf } from "@/game/perf/frame-profiler-instance";
import { atmosphereFrame } from "../atmosphere/atmosphere-frame-instance";
import { loadedSolidColumnAt } from "../atmosphere/shelter/loaded-solid-columns";
import { terrainOnlySampler, terrainWaterSampler } from "../terrain/terrain-only-sampler";
import {
  RAIN_SPLASH_SLOTS,
  createRainSplashPool,
  rainSplashChance,
  resetRainSplashPool,
  rollRainSplashes,
  writeRainSplashMatrices,
  type IRainSurface,
} from "./rain-splashes";

/** The spray's colour (sRGB): a pale, rain-grey white. */
const RAIN_SPLASH_COLOR = "#dce8f2" as const satisfies string;

export default function RainSplashes(): ReactElement {
  const meshRef = useRef<InstancedMesh>(null);
  const pool = useMemo(() => createRainSplashPool(), []);
  const geometry = useMemo(() => new BoxGeometry(1, 1, 1), []);
  const material = useMemo(
    () => new MeshStandardMaterial({ color: new Color(RAIN_SPLASH_COLOR), roughness: 0.4 }),
    [],
  );
  // The terrain samplers are brought up to date once a frame, not per drop
  const surface = useMemo(
    (): IRainSurface & { sampleGround: TGroundHeightSampler; sampleWater: TWaterLevelSampler } => ({
      sampleGround: terrainOnlySampler(),
      sampleWater: terrainWaterSampler(),
      ground(x, z) {
        return this.sampleGround(x, z);
      },
      water(x, z) {
        return this.sampleWater(x, z);
      },
      column: loadedSolidColumnAt,
    }),
    [],
  );

  useFrame(({ camera }): void => {
    const mesh = meshRef.current;
    if (!mesh) {
      return;
    }
    const frame = atmosphereFrame;
    const chance: number = rainSplashChance(frame.precipitation, frame.snow, frame.sheltered, frame.underwater);
    if (chance <= 0.01) {
      if (mesh.visible) {
        mesh.visible = false;
        resetRainSplashPool(pool);
      }
      return;
    }
    mesh.visible = true;
    surface.sampleGround = terrainOnlySampler();
    surface.sampleWater = terrainWaterSampler();
    measurePerf("weather.rainSplashes", (): void => {
      rollRainSplashes(pool, frame.elapsed, chance, camera.position.x, camera.position.z, frame.world_seed, surface);
      const matrices = mesh.instanceMatrix;
      const count: number = writeRainSplashMatrices(pool, frame.elapsed, matrices.array as Float32Array);
      mesh.count = count;
      matrices.clearUpdateRanges();
      matrices.addUpdateRange(0, count * 16);
      matrices.needsUpdate = true;
    });
  });

  return (
    <instancedMesh
      ref={meshRef}
      args={[geometry, material, RAIN_SPLASH_SLOTS]}
      // The splashes follow the camera; their bounds are never stale
      frustumCulled={false}
      visible={false}
      onUpdate={(mesh: InstancedMesh): void => {
        mesh.instanceMatrix.setUsage(DynamicDrawUsage);
        mesh.count = 0;
      }}
    />
  );
}

export { RainSplashes };
