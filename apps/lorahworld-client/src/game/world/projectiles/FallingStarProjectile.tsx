"use client";

import { useMemo, useRef, type ReactElement } from "react";
import { extend, useFrame } from "@react-three/fiber";
import {
  AdditiveBlending,
  ConeGeometry,
  Mesh,
  MeshBasicMaterial,
  OctahedronGeometry,
  SphereGeometry,
  Vector3,
  Group,
} from "three";
import PooledPointLight from "@/game/world/lights/PooledPointLight";
import useProjectile from "./useProjectile";
import { orientProjectileGroup, placeProjectileGroup } from "./projectile-flight-transform";
import { CHARACTER_TRANSFORM_FRAME_PRIORITY } from "@/game/frameLoopPriorities";
import type { ProjectileModelProps } from "./projectile-models";
import { seedFraction } from "@/game/world/effects/shared/effect-seed";

extend({ ConeGeometry, Group, Mesh, MeshBasicMaterial, OctahedronGeometry, SphereGeometry });

const CORE_COLOR = "#fffbe8";
const GLOW_COLOR = "#c8b4ff";

/** The star is authored along +Z, its head leading. */
const STAR_AXIS = new Vector3(0, 0, 1);

/**
 * One of Starfall's falling stars: a white-hot, four-pointed spark spinning
 * in a violet halo, with a long fading tail of light streaming behind it
 * (and the starlight the particle system sheds behind that). Turned along
 * its fall every frame, each star twinkling out of step with the others of
 * its shower. A projectileRemoved event unmounts it.
 */
export default function FallingStarProjectile({
  projectile_id,
}: ProjectileModelProps): ReactElement | null {
  const groupRef = useRef<Group | null>(null);
  const sparkRef = useRef<Mesh | null>(null);
  const haloRef = useRef<Mesh | null>(null);
  const projectile = useProjectile(projectile_id);
  const phase: number = useMemo(() => seedFraction(projectile_id) * Math.PI * 2, [projectile_id]);

  useFrame((state) => {
    const group = groupRef.current;
    if (!group || !projectile) return;
    const size: number = placeProjectileGroup(group, projectile);
    orientProjectileGroup(group, projectile, STAR_AXIS);
    group.scale.setScalar(size);
    const t: number = state.clock.elapsedTime;
    sparkRef.current?.rotation.set(0, 0, t * 9 + phase);
    haloRef.current?.scale.setScalar(1 + Math.sin(t * 28 + phase) * 0.18);
  }, CHARACTER_TRANSFORM_FRAME_PRIORITY);

  if (!projectile) {
    return null;
  }

  return (
    <group ref={groupRef}>
      {/* The spark: a squashed octahedron reads as a four-pointed star */}
      <mesh ref={sparkRef} scale={[1, 1, 0.35]}>
        <octahedronGeometry args={[0.26, 0]} />
        <meshBasicMaterial color={CORE_COLOR} />
      </mesh>
      {/* Its halo */}
      <mesh ref={haloRef}>
        <sphereGeometry args={[0.32, 12, 10]} />
        <meshBasicMaterial
          color={GLOW_COLOR}
          transparent
          opacity={0.45}
          blending={AdditiveBlending}
          depthWrite={false}
        />
      </mesh>
      {/* The long tail of light behind it */}
      <mesh position={[0, 0, -1.3]} rotation={[-Math.PI / 2, 0, 0]}>
        <coneGeometry args={[0.16, 2.4, 10, 1, true]} />
        <meshBasicMaterial
          color={GLOW_COLOR}
          transparent
          opacity={0.3}
          blending={AdditiveBlending}
          depthWrite={false}
        />
      </mesh>
      <PooledPointLight color={GLOW_COLOR} intensity={4} distance={7} decay={2} />
    </group>
  );
}
