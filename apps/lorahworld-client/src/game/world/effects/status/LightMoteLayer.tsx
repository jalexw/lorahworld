"use client";

import { useRef, type ReactElement } from "react";
import { extend, useFrame } from "@react-three/fiber";
import { Mesh, SphereGeometry, Group } from "three";
import PooledPointLight, { type IPointLightHandle } from "@/game/world/lights/PooledPointLight";
import useDisposable from "../shared/useDisposable";
import { createCoreMaterial, createGlowMaterial } from "../shared/effect-materials";
import type { StatusLayerProps, TStatusLayerOf } from "./StatusLayerProps";

extend({ Group, Mesh, SphereGeometry });

/** How fast the mote drifts round its bearer's head, and how far out. */
const DRIFT_RADIANS_PER_SECOND = 0.55;
const DRIFT_RADIUS_PER_GIRTH = 1.8;

/**
 * Lumen: a mote of warm light floating at its bearer's shoulder, drifting
 * slowly round their head and bobbing, its halo breathing — and a real
 * (pooled) point light lighting the ground and walls round them, which is
 * the point of it in a dark dungeon or at night. The light stays lit in
 * first person, where the mote itself is hidden with the body.
 */
export default function LightMoteLayer({
  layer,
  body,
}: StatusLayerProps<TStatusLayerOf<"light_mote">>): ReactElement {
  const moteRef = useRef<Group | null>(null);
  const haloRef = useRef<Mesh | null>(null);
  const lightRef = useRef<IPointLightHandle | null>(null);
  const coreMaterial = useDisposable(() => createCoreMaterial(layer.accent_color), [layer.accent_color]);
  const haloMaterial = useDisposable(() => createGlowMaterial(layer.color, 0.45), [layer.color]);
  const drift: number = body.radius * DRIFT_RADIUS_PER_GIRTH;
  const shoulderHeight: number = body.height * 0.95;

  useFrame((state) => {
    const t: number = state.clock.elapsedTime;
    const mote = moteRef.current;
    if (mote) {
      // Starting at the right shoulder and drifting slowly round
      const angle: number = -Math.PI / 2 + Math.sin(t * DRIFT_RADIANS_PER_SECOND) * 1.2;
      mote.position.set(Math.cos(angle) * drift, shoulderHeight + Math.sin(t * 2.2) * 0.08, Math.sin(angle) * drift);
    }
    const breath: number = 1 + Math.sin(t * 3.4) * 0.15;
    haloRef.current?.scale.setScalar(breath);
    if (lightRef.current) lightRef.current.intensity = layer.light_intensity * (0.92 + 0.08 * breath);
  });

  return (
    <group ref={moteRef} position={[0, shoulderHeight, -drift]}>
      <mesh material={coreMaterial}>
        <sphereGeometry args={[0.065, 12, 10]} />
      </mesh>
      <mesh ref={haloRef} material={haloMaterial}>
        <sphereGeometry args={[0.17, 14, 10]} />
      </mesh>
      <PooledPointLight
        ref={lightRef}
        color={layer.color}
        intensity={layer.light_intensity}
        distance={layer.light_distance}
        decay={2}
      />
    </group>
  );
}
