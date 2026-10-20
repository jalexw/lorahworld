"use client";

import { useRef, type ReactElement } from "react";
import { extend, useFrame } from "@react-three/fiber";
import {
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  SphereGeometry,
  type Group,
} from "three";
import PooledPointLight from "@/game/world/lights/PooledPointLight";
import useProjectile from "./useProjectile";
import { placeProjectileGroup } from "./projectile-flight-transform";
import { CHARACTER_TRANSFORM_FRAME_PRIORITY } from "@/game/frameLoopPriorities";
import type { ProjectileModelProps } from "./projectile-models";

extend({ Mesh, MeshBasicMaterial, MeshStandardMaterial, SphereGeometry });

const DRAIN_CORE_COLOR = "#ffc2d1";
const DRAIN_SHELL_COLOR = "#c8264f";
const DRAIN_WISP_COLOR = "#5ee878";

/** How many wisps spiral round the orb, and how far out. */
const WISP_COUNT = 3;
const WISP_RADIUS = 0.3;

/**
 * Life Drain in flight: a dark crimson orb with a pale, throbbing heart
 * and wisps of green life spiralling round it — the life it will draw
 * back to its caster. Positioned like every projectile from its spawn
 * event; a projectileRemoved event unmounts it.
 */
export default function LifeDrainProjectile({
  projectile_id,
}: ProjectileModelProps): ReactElement | null {
  const groupRef = useRef<Group | null>(null);
  const wispsRef = useRef<Group | null>(null);
  const projectile = useProjectile(projectile_id);

  useFrame((state) => {
    const group = groupRef.current;
    if (!group || !projectile) return;
    const size: number = placeProjectileGroup(group, projectile);
    const t: number = state.clock.elapsedTime;
    // A heartbeat: two quick throbs, then a rest
    const beat: number = Math.max(0, Math.sin(t * 9)) * 0.12;
    group.scale.setScalar((1 + beat) * size);
    const wisps = wispsRef.current;
    if (wisps) {
      wisps.rotation.z = t * 7;
      wisps.rotation.y = t * 2;
    }
  }, CHARACTER_TRANSFORM_FRAME_PRIORITY);

  if (!projectile) {
    return null;
  }

  return (
    <group ref={groupRef}>
      {/* Pale heart */}
      <mesh>
        <sphereGeometry args={[0.1, 10, 10]} />
        <meshBasicMaterial color={DRAIN_CORE_COLOR} />
      </mesh>
      {/* Dark crimson shell */}
      <mesh>
        <sphereGeometry args={[0.24, 14, 14]} />
        <meshStandardMaterial
          color={DRAIN_SHELL_COLOR}
          emissive={DRAIN_SHELL_COLOR}
          emissiveIntensity={0.9}
          transparent
          opacity={0.6}
        />
      </mesh>
      {/* Wisps of life spiralling round it */}
      <group ref={wispsRef}>
        {Array.from({ length: WISP_COUNT }, (_, index) => {
          const angle: number = (index / WISP_COUNT) * Math.PI * 2;
          return (
            <mesh
              key={index}
              position={[Math.cos(angle) * WISP_RADIUS, Math.sin(angle) * WISP_RADIUS, 0]}
            >
              <sphereGeometry args={[0.045, 6, 6]} />
              <meshBasicMaterial color={DRAIN_WISP_COLOR} transparent opacity={0.85} />
            </mesh>
          );
        })}
      </group>
      <PooledPointLight color={DRAIN_SHELL_COLOR} intensity={3} distance={5} decay={2} />
    </group>
  );
}
