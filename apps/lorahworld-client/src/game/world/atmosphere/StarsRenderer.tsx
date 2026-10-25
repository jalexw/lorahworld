"use client";

// StarsRenderer.tsx
//
// The night sky's stars: one point cloud on a sphere around the camera,
// turned about the celestial pole by the world's time of day so the stars
// wheel across the sky through the night (see celestial-sphere.ts). The
// atmosphere frame says how strongly they show — 0 by day, under cloud, under
// water and in worlds without an open sky, easing up after dusk on clear
// nights — and the
// cloud is hidden outright at zero so a daytime or underground world costs
// nothing to draw.

import { useEffect, useMemo, useRef, type ReactElement } from "react";
import { extend, useFrame } from "@react-three/fiber";
import { Points, Vector3 } from "three";
import { generateStarField } from "./star-field";
import { createStarGeometry, createStarMaterial } from "./star-material";
import { getCelestialPole, getSkyRotationAngle } from "./celestial-sphere";
import { SKY_DISTANCE, SKY_RENDER_ORDER } from "./sky-layer";
import { atmosphereFrame } from "./atmosphere-frame-instance";

extend({ Points });

const CELESTIAL_POLE = new Vector3(...getCelestialPole());

function StarsRenderer(): ReactElement {
  const pointsRef = useRef<Points>(null);
  const geometry = useMemo(() => createStarGeometry(generateStarField()), []);
  const material = useMemo(() => createStarMaterial(), []);
  useEffect(
    () => (): void => {
      geometry.dispose();
      material.dispose();
    },
    [geometry, material],
  );

  useFrame(({ camera, clock, gl }) => {
    const points = pointsRef.current;
    if (!points) {
      return;
    }
    const visibility: number = Math.min(
      1,
      Math.max(0, atmosphereFrame.star_visibility * (1 - atmosphereFrame.sky_occlusion)),
    );
    if (visibility <= 0.005) {
      points.visible = false;
      return;
    }
    points.visible = true;
    material.uniforms.uVisibility.value = visibility;
    material.uniforms.uTime.value = clock.elapsedTime;
    material.uniforms.uPixelRatio.value = gl.getPixelRatio();
    points.position.copy(camera.position);
    points.quaternion.setFromAxisAngle(
      CELESTIAL_POLE,
      getSkyRotationAngle(atmosphereFrame.phase),
    );
  });

  return (
    <points
      ref={pointsRef}
      geometry={geometry}
      material={material}
      scale={SKY_DISTANCE}
      renderOrder={SKY_RENDER_ORDER}
      frustumCulled={false}
      visible={false}
    />
  );
}

export { StarsRenderer };
export default StarsRenderer;
