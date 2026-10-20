"use client";

import { useMemo, useRef, type ReactElement } from "react";
import { extend, useFrame } from "@react-three/fiber";
import {
  AdditiveBlending,
  ConeGeometry,
  CylinderGeometry,
  Mesh,
  MeshBasicMaterial,
  Vector3,
  Group,
} from "three";
import PooledPointLight from "@/game/world/lights/PooledPointLight";
import useProjectile from "./useProjectile";
import {
  orientProjectileGroup,
  placeProjectileGroup,
} from "./projectile-flight-transform";
import { CHARACTER_TRANSFORM_FRAME_PRIORITY } from "@/game/frameLoopPriorities";
import type { ProjectileModelProps } from "./projectile-models";
import { seedFraction } from "@/game/world/effects/shared/effect-seed";

extend({ ConeGeometry, CylinderGeometry, Group, Mesh, MeshBasicMaterial });

const SHAFT_COLOR = "#fffbe8";
const GLOW_COLOR = "#ffe08a";

/** The arrow is authored along +Z, its head leading. */
const ARROW_AXIS = new Vector3(0, 0, 1);

/** Cylinders and cones stand along +Y; this lays them along the arrow. */
const ALONG_ARROW: [number, number, number] = [Math.PI / 2, 0, 0];

/**
 * One of Catastravia's arrows of light in flight (nine to a cast, fanned):
 * a slim white-gold shaft in a soft glow, a bright head and a short fading
 * tail of light. Turned along its flight every frame; the glow flickers so
 * a fan of them glitters. A projectileRemoved event unmounts it.
 */
export default function LightArrowProjectile({
  projectile_id,
}: ProjectileModelProps): ReactElement | null {
  const groupRef = useRef<Group | null>(null);
  const glowRef = useRef<Mesh | null>(null);
  // Spawn data never changes for a projectile's lifetime
  const projectile = useProjectile(projectile_id);
  // Each arrow of the fan glitters a little out of step with the rest
  const phase: number = useMemo(() => seedFraction(projectile_id) * Math.PI * 2, [projectile_id]);

  useFrame((state) => {
    const group = groupRef.current;
    if (!group || !projectile) return;
    const size: number = placeProjectileGroup(group, projectile);
    orientProjectileGroup(group, projectile, ARROW_AXIS);
    group.scale.setScalar(size);
    const flicker: number = 1 + Math.sin(state.clock.elapsedTime * 35 + phase) * 0.2;
    glowRef.current?.scale.set(flicker, 1, flicker);
  }, CHARACTER_TRANSFORM_FRAME_PRIORITY);

  if (!projectile) {
    return null;
  }

  return (
    <group ref={groupRef}>
      {/* The shaft */}
      <mesh rotation={ALONG_ARROW}>
        <cylinderGeometry args={[0.018, 0.018, 0.8, 6]} />
        <meshBasicMaterial color={SHAFT_COLOR} />
      </mesh>
      {/* Its glow */}
      <mesh ref={glowRef} rotation={ALONG_ARROW}>
        <cylinderGeometry args={[0.06, 0.06, 0.9, 8, 1, true]} />
        <meshBasicMaterial
          color={GLOW_COLOR}
          transparent
          opacity={0.4}
          blending={AdditiveBlending}
          depthWrite={false}
        />
      </mesh>
      {/* The head */}
      <mesh position={[0, 0, 0.48]} rotation={ALONG_ARROW}>
        <coneGeometry args={[0.055, 0.18, 8]} />
        <meshBasicMaterial color={SHAFT_COLOR} />
      </mesh>
      {/* A short tail of light */}
      <mesh position={[0, 0, -0.75]} rotation={[-Math.PI / 2, 0, 0]}>
        <coneGeometry args={[0.05, 0.7, 8, 1, true]} />
        <meshBasicMaterial
          color={GLOW_COLOR}
          transparent
          opacity={0.25}
          blending={AdditiveBlending}
          depthWrite={false}
        />
      </mesh>
      <PooledPointLight color={GLOW_COLOR} intensity={2.5} distance={5} decay={2} />
    </group>
  );
}
