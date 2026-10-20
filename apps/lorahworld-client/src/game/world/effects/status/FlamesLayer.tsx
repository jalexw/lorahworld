"use client";

import { useRef, type ReactElement } from "react";
import { extend, useFrame } from "@react-three/fiber";
import { ConeGeometry, Mesh, Group} from "three";
import PooledPointLight, { type IPointLightHandle } from "@/game/world/lights/PooledPointLight";
import useDisposable from "../shared/useDisposable";
import { createGlowMaterial } from "../shared/effect-materials";
import { ringPoints } from "../shared/effect-layout";
import type { StatusLayerProps, TStatusLayerOf } from "./StatusLayerProps";

extend({ ConeGeometry, Group, Mesh });

/**
 * Burning: tongues of flame licking up round the burning mob, each a
 * flickering cone with a paler heart, leaping and dying out of step, and a
 * flickering firelight cast round it (a pooled light, so a burning mob
 * glows in the dark).
 */
export default function FlamesLayer({
  layer,
  body,
}: StatusLayerProps<TStatusLayerOf<"flames">>): ReactElement {
  const flameRefs = useRef<(Mesh | null)[]>([]);
  const heartRefs = useRef<(Mesh | null)[]>([]);
  const lightRef = useRef<IPointLightHandle | null>(null);
  // A flame stands on its base along +Y
  const geometry = useDisposable(() => new ConeGeometry(0.5, 1, 7, 1, true).translate(0, 0.5, 0), []);
  const flameMaterial = useDisposable(() => createGlowMaterial(layer.color, 0.7), [layer.color]);
  const heartMaterial = useDisposable(() => createGlowMaterial(layer.accent_color, 0.75), [layer.accent_color]);
  const spots = ringPoints(layer.count, body.radius * 0.75, 0.4);
  const width: number = Math.max(0.2, body.radius * 0.7);
  const tallest: number = body.height * 0.65;

  useFrame((state) => {
    const t: number = state.clock.elapsedTime;
    for (let index = 0; index < layer.count; index++) {
      const leap: number = 0.55 + 0.45 * Math.abs(Math.sin(t * 7 + index * 1.9));
      const flicker: number = 1 + Math.sin(t * 23 + index * 3.1) * 0.15;
      flameRefs.current[index]?.scale.set(width * flicker, tallest * leap, width * flicker);
      heartRefs.current[index]?.scale.set(width * 0.5, tallest * leap * 0.6, width * 0.5);
    }
    if (lightRef.current) {
      lightRef.current.intensity = layer.light_intensity * (0.8 + 0.2 * Math.sin(t * 19) * Math.sin(t * 7.3));
    }
  });

  return (
    <>
      {spots.map(([x, z], index) => (
        <group key={index} position={[x, 0.05, z]}>
          <mesh
            ref={(mesh) => {
              flameRefs.current[index] = mesh;
            }}
            geometry={geometry}
            material={flameMaterial}
            scale={0.001}
          />
          <mesh
            ref={(mesh) => {
              heartRefs.current[index] = mesh;
            }}
            geometry={geometry}
            material={heartMaterial}
            scale={0.001}
          />
        </group>
      ))}
      <PooledPointLight
        ref={lightRef}
        position={[0, body.height * 0.5, 0]}
        color={layer.color}
        intensity={layer.light_intensity}
        distance={5}
        decay={2}
      />
    </>
  );
}
