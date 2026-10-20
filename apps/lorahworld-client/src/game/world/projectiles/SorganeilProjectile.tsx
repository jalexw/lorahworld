"use client";

import { useRef, type ReactElement } from "react";
import { extend, useFrame } from "@react-three/fiber";
import {
  AdditiveBlending,
  BoxGeometry,
  Mesh,
  MeshBasicMaterial,
  SphereGeometry,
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

extend({ BoxGeometry, Group, Mesh, MeshBasicMaterial, SphereGeometry, TorusGeometry });

const RING_COLOR = "#a46bff";
const EYE_COLOR = "#f3e6ff";
const PUPIL_COLOR = "#3b1670";

/** The ring faces +Z (a torus lies across it); it flies face first. */
const RING_FACING = new Vector3(0, 0, 1);

/** Runes set round the inner ring. */
const RUNE_COUNT = 6;
const INNER_RING_RADIUS = 0.24;

/**
 * Sorganeil in flight — the binding spell: a ring of violet light flying
 * face first with a second, rune-set ring turning the other way inside it
 * and an eye of pale light staring out of its centre. Whatever it strikes
 * is held fast. A projectileRemoved event unmounts it.
 */
export default function SorganeilProjectile({
  projectile_id,
}: ProjectileModelProps): ReactElement | null {
  const groupRef = useRef<Group | null>(null);
  const outerRef = useRef<Mesh | null>(null);
  const innerRef = useRef<Group | null>(null);
  const eyeRef = useRef<Group | null>(null);
  // Spawn data never changes for a projectile's lifetime
  const projectile = useProjectile(projectile_id);

  useFrame((state) => {
    const group = groupRef.current;
    if (!group || !projectile) return;
    const size: number = placeProjectileGroup(group, projectile);
    orientProjectileGroup(group, projectile, RING_FACING);
    group.scale.setScalar(size);
    const t: number = state.clock.elapsedTime;
    if (outerRef.current) outerRef.current.rotation.z = t * 2.5;
    if (innerRef.current) innerRef.current.rotation.z = -t * 4;
    // The eye narrows and widens, as if it were looking for its quarry
    eyeRef.current?.scale.set(1, 0.75 + Math.sin(t * 3) * 0.25, 1);
  }, CHARACTER_TRANSFORM_FRAME_PRIORITY);

  if (!projectile) {
    return null;
  }

  return (
    <group ref={groupRef}>
      {/* The outer ring of light */}
      <mesh ref={outerRef}>
        <torusGeometry args={[0.36, 0.03, 8, 32]} />
        <meshBasicMaterial
          color={RING_COLOR}
          transparent
          opacity={0.9}
          blending={AdditiveBlending}
          depthWrite={false}
        />
      </mesh>
      {/* The inner ring and its runes, turning the other way */}
      <group ref={innerRef}>
        <mesh>
          <torusGeometry args={[INNER_RING_RADIUS, 0.012, 6, 28]} />
          <meshBasicMaterial color={EYE_COLOR} transparent opacity={0.7} />
        </mesh>
        {Array.from({ length: RUNE_COUNT }, (_, index) => {
          const angle: number = (index / RUNE_COUNT) * Math.PI * 2;
          return (
            <mesh
              key={index}
              position={[Math.cos(angle) * INNER_RING_RADIUS, Math.sin(angle) * INNER_RING_RADIUS, 0]}
              rotation={[0, 0, angle]}
            >
              <boxGeometry args={[0.025, 0.07, 0.02]} />
              <meshBasicMaterial color={RING_COLOR} />
            </mesh>
          );
        })}
      </group>
      {/* The eye: an almond of pale light with a dark slit of a pupil */}
      <group ref={eyeRef}>
        <mesh scale={[0.2, 0.1, 0.05]}>
          <sphereGeometry args={[1, 14, 10]} />
          <meshBasicMaterial
            color={RING_COLOR}
            transparent
            opacity={0.55}
            blending={AdditiveBlending}
            depthWrite={false}
          />
        </mesh>
        <mesh scale={[0.13, 0.06, 0.035]}>
          <sphereGeometry args={[1, 14, 10]} />
          <meshBasicMaterial color={EYE_COLOR} />
        </mesh>
        <mesh position={[0, 0, 0.03]} scale={[0.022, 0.05, 0.02]}>
          <sphereGeometry args={[1, 8, 8]} />
          <meshBasicMaterial color={PUPIL_COLOR} />
        </mesh>
      </group>
      <PooledPointLight color={RING_COLOR} intensity={5} distance={7} decay={2} />
    </group>
  );
}
