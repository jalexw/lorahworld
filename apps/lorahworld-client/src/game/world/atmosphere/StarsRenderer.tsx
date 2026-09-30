"use client";

// StarsRenderer.tsx
//
// The night sky's stars: one point cloud on a sphere around the camera,
// turned about the celestial pole by the world's time of day so the stars
// wheel across the sky through the night (see celestial-sphere.ts). The
// atmosphere hands in how strongly they show — 0 by day, under cloud and in
// worlds without an open sky, easing up after dusk on clear nights — and the
// cloud is hidden outright at zero so a daytime or underground world costs
// nothing to draw.

import { useEffect, useMemo, useRef, type ReactElement, type RefObject } from "react";
import { extend, useFrame } from "@react-three/fiber";
import { Points, Vector3 } from "three";
import { generateStarField } from "./star-field";
import { createStarGeometry, createStarMaterial } from "./star-material";
import { getCelestialPole, getSkyRotationAngle } from "./celestial-sphere";
import { SKY_DISTANCE, SKY_RENDER_ORDER } from "./sky-layer";

extend({ Points });

const CELESTIAL_POLE = new Vector3(...getCelestialPole());

export interface StarsRendererProps {
  /** The world's time-of-day phase (0 sunrise, 0.25 noon, 0.5 sunset, 0.75 midnight). */
  phaseRef: RefObject<number>;
  /** 0..1, eased by the atmosphere: how strongly the stars show. */
  visibilityRef: RefObject<number>;
}

function StarsRenderer({ phaseRef, visibilityRef }: StarsRendererProps): ReactElement {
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
    const visibility: number = Math.min(1, Math.max(0, visibilityRef.current ?? 0));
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
      getSkyRotationAngle(phaseRef.current ?? 0),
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
