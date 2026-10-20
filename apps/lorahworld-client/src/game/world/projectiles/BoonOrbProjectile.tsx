"use client";

import { useRef, type ReactElement } from "react";
import { extend, useFrame } from "@react-three/fiber";
import {
  AdditiveBlending,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  OctahedronGeometry,
  SphereGeometry,
  Group,
} from "three";
import PooledPointLight from "@/game/world/lights/PooledPointLight";
import useProjectile from "./useProjectile";
import { placeProjectileGroup } from "./projectile-flight-transform";
import { CHARACTER_TRANSFORM_FRAME_PRIORITY } from "@/game/frameLoopPriorities";
import type { ProjectileModelProps } from "./projectile-models";

extend({ Group, Mesh, MeshBasicMaterial, MeshStandardMaterial, OctahedronGeometry, SphereGeometry });

const BOON_CORE_COLOR = "#fff6d0";
const BOON_SHELL_COLOR = "#ffd166";

/** Twinkling sparks circling the mote: [angle, height, size]. */
const SPARKS: readonly (readonly [number, number, number])[] = [
  [0, 0.08, 0.04],
  [(Math.PI * 2) / 3, -0.06, 0.03],
  [(Math.PI * 4) / 3, 0.02, 0.035],
];
const SPARK_ORBIT_RADIUS = 0.3;

/**
 * Boon in flight: a soft golden mote, smaller and gentler than an attack,
 * breathing as it drifts and circled by three twinkling sparks. It passes
 * through mobs to the first ally it reaches, where it bursts into a golden
 * bloom. A projectileRemoved event unmounts it.
 */
export default function BoonOrbProjectile({
  projectile_id,
}: ProjectileModelProps): ReactElement | null {
  const groupRef = useRef<Group | null>(null);
  const sparksRef = useRef<Group | null>(null);
  // Spawn data never changes for a projectile's lifetime
  const projectile = useProjectile(projectile_id);

  useFrame((state) => {
    const group = groupRef.current;
    if (!group || !projectile) return;
    const size: number = placeProjectileGroup(group, projectile);
    const t: number = state.clock.elapsedTime;
    group.scale.setScalar((1 + Math.sin(t * 5) * 0.1) * size);
    const sparks = sparksRef.current;
    if (sparks) {
      sparks.rotation.y = t * 5;
      sparks.rotation.z = Math.sin(t * 2) * 0.5;
    }
  }, CHARACTER_TRANSFORM_FRAME_PRIORITY);

  if (!projectile) {
    return null;
  }

  return (
    <group ref={groupRef}>
      {/* Warm core */}
      <mesh>
        <sphereGeometry args={[0.1, 12, 12]} />
        <meshBasicMaterial color={BOON_CORE_COLOR} />
      </mesh>
      {/* Golden shell */}
      <mesh>
        <sphereGeometry args={[0.22, 14, 14]} />
        <meshStandardMaterial
          color={BOON_SHELL_COLOR}
          emissive={BOON_SHELL_COLOR}
          emissiveIntensity={1.2}
          transparent
          opacity={0.45}
        />
      </mesh>
      {/* Sparks circling it */}
      <group ref={sparksRef}>
        {SPARKS.map(([angle, height, sparkSize]) => (
          <mesh
            key={angle}
            position={[
              Math.cos(angle) * SPARK_ORBIT_RADIUS,
              height,
              Math.sin(angle) * SPARK_ORBIT_RADIUS,
            ]}
          >
            <octahedronGeometry args={[sparkSize, 0]} />
            <meshBasicMaterial
              color={BOON_CORE_COLOR}
              transparent
              opacity={0.9}
              blending={AdditiveBlending}
              depthWrite={false}
            />
          </mesh>
        ))}
      </group>
      <PooledPointLight color={BOON_SHELL_COLOR} intensity={4} distance={6} decay={2} />
    </group>
  );
}
