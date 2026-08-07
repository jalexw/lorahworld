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

extend({
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  PointLight,
  SphereGeometry,
});

const FIRE_CORE_COLOR = "#ffd23f";
const FIRE_SHELL_COLOR = "#ff7a1a";

export interface FireballProjectileProps {
  projectile_id: string;
}

/**
 * A fireball in flight. Projectiles fly in a straight line at constant
 * velocity, so the position is extrapolated exactly from the spawn event —
 * no lerp or reconciliation needed; a projectileRemoved event unmounts it.
 */
export default function FireballProjectile({
  projectile_id,
}: FireballProjectileProps): ReactElement | null {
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
    // Flicker
    const flicker: number = 1 + Math.sin(state.clock.elapsedTime * 30) * 0.12;
    group.scale.setScalar(flicker);
  }, CHARACTER_TRANSFORM_FRAME_PRIORITY);

  if (!projectile) {
    return null;
  }

  return (
    <group ref={groupRef}>
      {/* Bright core */}
      <mesh>
        <sphereGeometry args={[0.16, 12, 12]} />
        <meshBasicMaterial color={FIRE_CORE_COLOR} />
      </mesh>
      {/* Flame shell */}
      <mesh>
        <sphereGeometry args={[0.3, 12, 12]} />
        <meshStandardMaterial
          color={FIRE_SHELL_COLOR}
          emissive={FIRE_SHELL_COLOR}
          emissiveIntensity={1.6}
          transparent
          opacity={0.55}
        />
      </mesh>
      {/* Light cast onto the world as it flies past */}
      <pointLight
        color={FIRE_SHELL_COLOR}
        intensity={6}
        distance={7}
        decay={2}
      />
    </group>
  );
}
