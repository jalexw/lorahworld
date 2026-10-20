"use client";

import { useRef, type ReactElement } from "react";
import { extend, useFrame } from "@react-three/fiber";
import {
  AdditiveBlending,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  OctahedronGeometry,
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

extend({ Group, Mesh, MeshBasicMaterial, MeshStandardMaterial, OctahedronGeometry });

const ICE_COLOR = "#c8f1ff";
const ICE_GLOW_COLOR = "#5fc8ff";
const FROST_MOTE_COLOR = "#eafaff";

/** The splinter is authored along +Z, its point leading. */
const SHARD_AXIS = new Vector3(0, 0, 1);

/** Motes of frost shed in the shard's wake, relative to its centre. */
const FROST_MOTES: readonly (readonly [number, number, number])[] = [
  [0.08, 0.05, -0.42],
  [-0.06, -0.07, -0.6],
  [0.03, 0.09, -0.78],
];

/**
 * An ice shard in flight: a faceted splinter of clear blue ice spinning
 * round its own line of flight, a paler crystal inside it and a few motes
 * of frost trailing behind. Ice Lance draws it big, Glacial Prison a little
 * bigger than a plain shard (the spell's `scale`). A projectileRemoved event
 * unmounts it.
 */
export default function IceShardProjectile({
  projectile_id,
}: ProjectileModelProps): ReactElement | null {
  const groupRef = useRef<Group | null>(null);
  const spinRef = useRef<Group | null>(null);
  // Spawn data never changes for a projectile's lifetime
  const projectile = useProjectile(projectile_id);

  useFrame((state) => {
    const group = groupRef.current;
    if (!group || !projectile) return;
    const size: number = placeProjectileGroup(group, projectile);
    orientProjectileGroup(group, projectile, SHARD_AXIS);
    group.scale.setScalar(size);
    const spin = spinRef.current;
    if (spin) {
      // Spinning like a thrown spike round the way it flies
      spin.rotation.z = state.clock.elapsedTime * 14;
    }
  }, CHARACTER_TRANSFORM_FRAME_PRIORITY);

  if (!projectile) {
    return null;
  }

  return (
    <group ref={groupRef}>
      <group ref={spinRef}>
        {/* The splinter: a stretched octahedron, faceted like cut ice */}
        <mesh scale={[0.13, 0.1, 0.46]}>
          <octahedronGeometry args={[1, 0]} />
          <meshStandardMaterial
            color={ICE_COLOR}
            emissive={ICE_GLOW_COLOR}
            emissiveIntensity={0.55}
            roughness={0.15}
            metalness={0.1}
            transparent
            opacity={0.82}
            flatShading
          />
        </mesh>
        {/* A paler crystal inside */}
        <mesh scale={[0.05, 0.05, 0.3]}>
          <octahedronGeometry args={[1, 0]} />
          <meshBasicMaterial color={FROST_MOTE_COLOR} />
        </mesh>
      </group>
      {/* Frost shed in its wake */}
      {FROST_MOTES.map((offset) => (
        <mesh key={offset.join(",")} position={[...offset]}>
          <octahedronGeometry args={[0.035, 0]} />
          <meshBasicMaterial
            color={FROST_MOTE_COLOR}
            transparent
            opacity={0.7}
            blending={AdditiveBlending}
            depthWrite={false}
          />
        </mesh>
      ))}
      {/* A faint, cold light */}
      <PooledPointLight color={ICE_GLOW_COLOR} intensity={2.5} distance={5} decay={2} />
    </group>
  );
}
