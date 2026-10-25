"use client";

// ShootingStarsRenderer.tsx
//
// Shooting stars streaking across clear night skies — many more on a meteor
// shower night, all flying out from its radiant. Which meteors burn right
// now is a pure function of the world's seed and its smoothed clock
// (`shooting-stars.ts`), so players standing together see the same one;
// each frame the burning ones are written into a fixed set of streak quads
// (`shooting-star-streaks.ts`) on the sky sphere round the camera and added
// onto the sky (`shooting-star-material.ts`). Only on clear, dark nights
// (the atmosphere frame's star visibility, less what of the sky the camera
// cannot see); the mesh is hidden whenever no meteor is burning or none
// could show, so most frames cost a few dice rolls and nothing to draw.

import { useEffect, useMemo, useRef, type ReactElement } from "react";
import { extend, useFrame } from "@react-three/fiber";
import { Mesh, type BufferAttribute } from "three";
import { measurePerf } from "@/game/perf/frame-profiler-instance";
import { atmosphereFrame } from "../atmosphere-frame-instance";
import { SHOOTING_STAR_RENDER_ORDER, SKY_DISTANCE } from "../sky-layer";
import { MAX_ACTIVE_SHOOTING_STARS, createShootingStar, sampleShootingStars } from "./shooting-stars";
import {
  createShootingStarGeometry,
  getShootingStarVisibility,
  writeShootingStarStreaks,
} from "./shooting-star-streaks";
import { createShootingStarMaterial } from "./shooting-star-material";

extend({ Mesh });

function ShootingStarsRenderer(): ReactElement {
  const meshRef = useRef<Mesh>(null);
  const geometry = useMemo(() => createShootingStarGeometry(MAX_ACTIVE_SHOOTING_STARS), []);
  const material = useMemo(() => createShootingStarMaterial(), []);
  /** Sample this frame's meteors and write their streaks; returns how many burn. */
  const update = useMemo(() => {
    const stars = Array.from({ length: MAX_ACTIVE_SHOOTING_STARS }, createShootingStar);
    const position = geometry.getAttribute("position") as BufferAttribute;
    const brightness = geometry.getAttribute("streakBrightness") as BufferAttribute;
    return (): number => {
      const frame = atmosphereFrame;
      const count: number = sampleShootingStars(frame.world_time_ms, frame.day_length_ms, frame.world_seed, stars);
      if (count > 0) {
        writeShootingStarStreaks(stars, count, position.array as Float32Array, brightness.array as Float32Array);
        position.needsUpdate = true;
        brightness.needsUpdate = true;
      }
      return count;
    };
  }, [geometry]);
  useEffect(
    () => (): void => {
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
    const visibility: number = frame.has_world_clock
      ? getShootingStarVisibility(frame.star_visibility * (1 - frame.sky_occlusion))
      : 0;
    if (visibility <= 0.005) {
      mesh.visible = false;
      return;
    }
    const burning: number = measurePerf("sky.shootingStars", update);
    mesh.visible = burning > 0;
    if (!mesh.visible) {
      return;
    }
    material.uniforms.uVisibility.value = visibility;
    mesh.position.copy(camera.position);
  });

  return (
    <mesh
      ref={meshRef}
      geometry={geometry}
      material={material}
      scale={SKY_DISTANCE}
      renderOrder={SHOOTING_STAR_RENDER_ORDER}
      frustumCulled={false}
      visible={false}
    />
  );
}

export { ShootingStarsRenderer };
export default ShootingStarsRenderer;
