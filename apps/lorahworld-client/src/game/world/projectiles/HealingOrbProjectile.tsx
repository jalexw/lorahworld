"use client";

import { useRef, type ReactElement } from "react";
import { extend, useFrame } from "@react-three/fiber";
import {
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  PointLight,
  SphereGeometry,
  TorusGeometry,
  type Group,
} from "three";
import useProjectilesStore from "@/stores/useProjectilesStore";
import { CHARACTER_TRANSFORM_FRAME_PRIORITY } from "@/game/frameLoopPriorities";
import type { ProjectileModelProps } from "./projectile-models";

extend({
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  PointLight,
  SphereGeometry,
  TorusGeometry,
});

const LIFE_CORE_COLOR = "#d8ffe0";
const LIFE_SHELL_COLOR = "#5ee878";

/**
 * A healing orb in flight: a soft, breathing sphere of green light with a
 * halo of motes circling it. Like every projectile its position is
 * extrapolated exactly from the spawn event (straight-line flight at
 * constant velocity); a projectileRemoved event unmounts it.
 */
export default function HealingOrbProjectile({
  projectile_id,
}: ProjectileModelProps): ReactElement | null {
  const groupRef = useRef<Group | null>(null);
  const haloRef = useRef<Group | null>(null);
  // Spawn data never changes for a projectile's lifetime
  const projectile = useProjectilesStore(
    (state) => state.projectiles[projectile_id],
  );

  useFrame((state) => {
    const group = groupRef.current;
    if (!group || !projectile) return;
    const elapsedSecs: number =
      (Date.now() - projectile.server_timestamp) / 1000;
    group.position.set(
      projectile.position[0] + projectile.velocity[0] * elapsedSecs,
      projectile.position[1] + projectile.velocity[1] * elapsedSecs,
      projectile.position[2] + projectile.velocity[2] * elapsedSecs,
    );
    const t: number = state.clock.elapsedTime;
    // A gentle breathing pulse rather than a flicker
    group.scale.setScalar(1 + Math.sin(t * 6) * 0.08);
    const halo = haloRef.current;
    if (halo) {
      halo.rotation.y = t * 4;
      halo.rotation.x = Math.sin(t * 2.5) * 0.6;
    }
  }, CHARACTER_TRANSFORM_FRAME_PRIORITY);

  if (!projectile) {
    return null;
  }

  return (
    <group ref={groupRef}>
      {/* Pale core */}
      <mesh>
        <sphereGeometry args={[0.13, 12, 12]} />
        <meshBasicMaterial color={LIFE_CORE_COLOR} />
      </mesh>
      {/* Soft green shell */}
      <mesh>
        <sphereGeometry args={[0.3, 14, 14]} />
        <meshStandardMaterial
          color={LIFE_SHELL_COLOR}
          emissive={LIFE_SHELL_COLOR}
          emissiveIntensity={1.1}
          transparent
          opacity={0.45}
        />
      </mesh>
      {/* A halo of motes circling the orb */}
      <group ref={haloRef}>
        <mesh rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[0.38, 0.018, 6, 24]} />
          <meshStandardMaterial
            color={LIFE_CORE_COLOR}
            emissive={LIFE_SHELL_COLOR}
            emissiveIntensity={0.9}
            transparent
            opacity={0.6}
          />
        </mesh>
        {[0, 1, 2, 3].map((index) => (
          <mesh
            key={index}
            position={[
              Math.cos((index / 4) * Math.PI * 2) * 0.38,
              0,
              Math.sin((index / 4) * Math.PI * 2) * 0.38,
            ]}
          >
            <sphereGeometry args={[0.04, 6, 6]} />
            <meshBasicMaterial color={LIFE_CORE_COLOR} />
          </mesh>
        ))}
      </group>
      {/* Warm light cast onto the world as it drifts past */}
      <pointLight
        color={LIFE_SHELL_COLOR}
        intensity={4}
        distance={6}
        decay={2}
      />
    </group>
  );
}
