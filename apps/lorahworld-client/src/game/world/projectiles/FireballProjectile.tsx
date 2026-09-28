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

extend({
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  SphereGeometry,
});

const FIRE_CORE_COLOR = "#ffd23f";
const FIRE_SHELL_COLOR = "#ff7a1a";

/**
 * A fireball in flight. Projectiles fly in a straight line at constant
 * velocity, so the position is extrapolated exactly from the spawn event —
 * no lerp or reconciliation needed; a projectileRemoved event unmounts it.
 */
export default function FireballProjectile({
  projectile_id,
}: ProjectileModelProps): ReactElement | null {
  const groupRef = useRef<Group | null>(null);
  // Spawn data never changes for a projectile's lifetime
  const projectile = useProjectile(projectile_id);

  useFrame((state) => {
    const group = groupRef.current;
    if (!group || !projectile) return;
    // Along its flight (arcing, if it has gravity), at its spell's size
    const size: number = placeProjectileGroup(group, projectile);
    // Flicker
    const flicker: number = 1 + Math.sin(state.clock.elapsedTime * 30) * 0.12;
    group.scale.setScalar(flicker * size);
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
      <PooledPointLight
        color={FIRE_SHELL_COLOR}
        intensity={6}
        distance={7}
        decay={2}
      />
    </group>
  );
}
