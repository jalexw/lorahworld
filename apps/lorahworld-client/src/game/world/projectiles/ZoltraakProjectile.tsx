"use client";

import { useRef, type ReactElement } from "react";
import { extend, useFrame } from "@react-three/fiber";
import {
  AdditiveBlending,
  ConeGeometry,
  CylinderGeometry,
  Mesh,
  MeshBasicMaterial,
  TorusGeometry,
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

extend({ ConeGeometry, CylinderGeometry, Group, Mesh, MeshBasicMaterial, TorusGeometry });

const ZOLTRAAK_CORE_COLOR = "#fbf7ff";
const ZOLTRAAK_SHEATH_COLOR = "#b9a4ff";

/** The lance is authored along +Z, its point leading. */
const LANCE_AXIS = new Vector3(0, 0, 1);

/** Cylinders and cones stand along +Y; this lays them along the lance. */
const ALONG_LANCE: [number, number, number] = [Math.PI / 2, 0, 0];

/**
 * Zoltraak in flight — "ordinary offensive magic": a fast, thin lance of
 * pale violet-white light, a white-hot core inside a shimmering sheath, a
 * small magic ring pulsing round its point and a long fading wake. Turned
 * along its flight every frame; a projectileRemoved event unmounts it.
 */
export default function ZoltraakProjectile({
  projectile_id,
}: ProjectileModelProps): ReactElement | null {
  const groupRef = useRef<Group | null>(null);
  const sheathRef = useRef<Mesh | null>(null);
  const ringRef = useRef<Mesh | null>(null);
  // Spawn data never changes for a projectile's lifetime
  const projectile = useProjectile(projectile_id);

  useFrame((state) => {
    const group = groupRef.current;
    if (!group || !projectile) return;
    const size: number = placeProjectileGroup(group, projectile);
    orientProjectileGroup(group, projectile, LANCE_AXIS);
    group.scale.setScalar(size);
    const t: number = state.clock.elapsedTime;
    // The sheath shimmers, the ring at the point pulses and turns
    sheathRef.current?.scale.set(1 + Math.sin(t * 40) * 0.15, 1, 1 + Math.sin(t * 40) * 0.15);
    const ring = ringRef.current;
    if (ring) {
      ring.rotation.z = t * 9;
      ring.scale.setScalar(1 + Math.sin(t * 18) * 0.12);
    }
  }, CHARACTER_TRANSFORM_FRAME_PRIORITY);

  if (!projectile) {
    return null;
  }

  return (
    <group ref={groupRef}>
      {/* White-hot core */}
      <mesh rotation={ALONG_LANCE}>
        <cylinderGeometry args={[0.035, 0.035, 1.1, 8]} />
        <meshBasicMaterial color={ZOLTRAAK_CORE_COLOR} />
      </mesh>
      {/* Shimmering violet sheath */}
      <mesh ref={sheathRef} rotation={ALONG_LANCE}>
        <cylinderGeometry args={[0.1, 0.1, 1.25, 10, 1, true]} />
        <meshBasicMaterial
          color={ZOLTRAAK_SHEATH_COLOR}
          transparent
          opacity={0.45}
          blending={AdditiveBlending}
          depthWrite={false}
        />
      </mesh>
      {/* The point */}
      <mesh position={[0, 0, 0.72]} rotation={ALONG_LANCE}>
        <coneGeometry args={[0.1, 0.32, 10]} />
        <meshBasicMaterial color={ZOLTRAAK_CORE_COLOR} transparent opacity={0.9} />
      </mesh>
      {/* A small magic ring round the point */}
      <mesh ref={ringRef} position={[0, 0, 0.45]}>
        <torusGeometry args={[0.2, 0.018, 6, 24]} />
        <meshBasicMaterial
          color={ZOLTRAAK_SHEATH_COLOR}
          transparent
          opacity={0.8}
          blending={AdditiveBlending}
          depthWrite={false}
        />
      </mesh>
      {/* A long wake fading out behind */}
      <mesh position={[0, 0, -1.35]} rotation={[-Math.PI / 2, 0, 0]}>
        <coneGeometry args={[0.09, 1.5, 10, 1, true]} />
        <meshBasicMaterial
          color={ZOLTRAAK_SHEATH_COLOR}
          transparent
          opacity={0.22}
          blending={AdditiveBlending}
          depthWrite={false}
        />
      </mesh>
      <PooledPointLight color={ZOLTRAAK_SHEATH_COLOR} intensity={5} distance={7} decay={2} />
    </group>
  );
}
