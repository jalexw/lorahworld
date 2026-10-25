"use client";

// SkyDomeRenderer.tsx
//
// The sky itself: a sphere round the camera painted horizon-to-zenith with
// the dusk glow under the sun (sky-dome-material.ts), fed from the shared
// atmosphere frame every frame. The first of the sky layer (sky-layer.ts),
// so the stars, sun, moon and clouds add onto it, and only where the world
// leaves the sky showing.

import { useEffect, useMemo, useRef, type ReactElement } from "react";
import { extend, useFrame } from "@react-three/fiber";
import { Mesh, SphereGeometry } from "three";
import { atmosphereFrame } from "./atmosphere-frame-instance";
import { createSkyDomeMaterial, getBloodMoonStain } from "./sky-dome-material";
import { SKY_DISTANCE, SKY_DOME_RENDER_ORDER } from "./sky-layer";

extend({ Mesh });

function SkyDomeRenderer(): ReactElement {
  const meshRef = useRef<Mesh>(null);
  const geometry = useMemo(() => new SphereGeometry(1, 32, 16), []);
  const material = useMemo(() => createSkyDomeMaterial(), []);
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
    const u = material.uniforms;
    u.uHorizon.value.copy(frame.sky_horizon);
    u.uZenith.value.copy(frame.sky_zenith);
    u.uGlowColor.value.copy(frame.dusk_glow);
    u.uGlowStrength.value = frame.dusk_glow_strength;
    u.uSunDirection.value.copy(frame.sun_direction);
    u.uFogColor.value.copy(frame.fog_color);
    u.uHaze.value = frame.haze;
    u.uFlash.value = frame.lightning_flash * (1 - frame.sky_occlusion);
    u.uBloodMoon.value = getBloodMoonStain(frame.blood_moon, frame.daylight, frame.moon_visibility);
    mesh.position.copy(camera.position);
  });

  return (
    <mesh
      ref={meshRef}
      geometry={geometry}
      material={material}
      scale={SKY_DISTANCE}
      renderOrder={SKY_DOME_RENDER_ORDER}
      frustumCulled={false}
    />
  );
}

export { SkyDomeRenderer };
export default SkyDomeRenderer;
