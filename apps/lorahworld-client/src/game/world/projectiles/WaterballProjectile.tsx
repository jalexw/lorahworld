"use client";

import { useRef, type ReactElement } from "react";
import { extend, useFrame } from "@react-three/fiber";
import {
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  PointLight,
  SphereGeometry,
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
});

const WATER_CORE_COLOR = "#c9f6ff";
const WATER_SHELL_COLOR = "#1ac8ff";

/**
 * A waterball in flight: a glassy sphere of water that wobbles as it goes.
 * Like every projectile its position is extrapolated exactly from the spawn
 * event (straight-line flight at constant velocity); a projectileRemoved
 * event unmounts it.
 */
export default function WaterballProjectile({
  projectile_id,
}: ProjectileModelProps): ReactElement | null {
  const groupRef = useRef<Group | null>(null);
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
    // Slosh: the sphere squashes and stretches as it flies
    const t: number = state.clock.elapsedTime * 18;
    group.scale.set(
      1 + Math.sin(t) * 0.14,
      1 - Math.sin(t) * 0.12,
      1 + Math.cos(t * 0.7) * 0.1,
    );
  }, CHARACTER_TRANSFORM_FRAME_PRIORITY);

  if (!projectile) {
    return null;
  }

  return (
    <group ref={groupRef}>
      {/* Pale core */}
      <mesh>
        <sphereGeometry args={[0.14, 12, 12]} />
        <meshBasicMaterial color={WATER_CORE_COLOR} />
      </mesh>
      {/* Glassy shell of water */}
      <mesh>
        <sphereGeometry args={[0.3, 14, 14]} />
        <meshStandardMaterial
          color={WATER_SHELL_COLOR}
          emissive={WATER_SHELL_COLOR}
          emissiveIntensity={0.9}
          transparent
          opacity={0.5}
          roughness={0.1}
          metalness={0.2}
        />
      </mesh>
      {/* Cool light cast onto the world as it flies past */}
      <pointLight
        color={WATER_SHELL_COLOR}
        intensity={4}
        distance={6}
        decay={2}
      />
    </group>
  );
}
