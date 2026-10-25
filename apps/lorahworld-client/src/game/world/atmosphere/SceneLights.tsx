"use client";

// SceneLights.tsx
//
// The scene's lights, driven by the atmosphere frame: an ambient light and a
// directional (sun) light eased to the intensities the world's atmosphere,
// weather and clock prescribe, brightened for an instant by a lightning
// flash. Also publishes them to `sceneLighting` for the materials that light
// themselves (the water).

import { useRef, type ReactElement } from "react";
import { useFrame } from "@react-three/fiber";
import type { AmbientLight, DirectionalLight } from "three";
import { atmosphereFrame } from "./atmosphere-frame-instance";
import { DIRECTIONAL_LIGHT_POSITION, sceneLighting } from "./scene-lighting";

/** Ambient light a full-strength lightning flash adds for its instant. */
export const LIGHTNING_FLASH_AMBIENT = 1.1 as const satisfies number;

function SceneLights(): ReactElement {
  const ambientRef = useRef<AmbientLight>(null);
  const directionalRef = useRef<DirectionalLight>(null);

  useFrame(() => {
    const frame = atmosphereFrame;
    const ambient: number =
      frame.ambient_intensity + LIGHTNING_FLASH_AMBIENT * frame.lightning_flash;
    if (ambientRef.current) {
      ambientRef.current.intensity = ambient;
    }
    if (directionalRef.current) {
      directionalRef.current.intensity = frame.directional_intensity;
    }
    sceneLighting.sky.copy(frame.sky_horizon);
    sceneLighting.ambient = ambient;
    sceneLighting.directional = frame.directional_intensity;
  });

  return (
    <>
      <ambientLight ref={ambientRef} intensity={atmosphereFrame.ambient_intensity} />
      <directionalLight
        ref={directionalRef}
        position={DIRECTIONAL_LIGHT_POSITION as [number, number, number]}
        intensity={atmosphereFrame.directional_intensity}
      />
    </>
  );
}

export { SceneLights };
export default SceneLights;
