"use client";

import { useRef, type ReactElement } from "react";
import { extend, useFrame } from "@react-three/fiber";
import {
  BoxGeometry,
  CylinderGeometry,
  Mesh,
  MeshStandardMaterial,
  SphereGeometry,
  TorusGeometry,
  type Group,
} from "three";
import type { MobModelProps } from "./MobModelProps";
import {
  BONE_COLOR,
  HIP_HEIGHT,
  SHOULDER_HEIGHT,
  SkeletonArm,
  SkeletonLeg,
  SkeletonSkull,
} from "./skeleton-parts";
import { advanceGaitPhase, easeToward, gaitAmplitude, horizontalSpeed } from "./animal-gait";
import useSharedMobMaterial from "./use-shared-mob-material";

extend({ Mesh, MeshStandardMaterial, SphereGeometry, CylinderGeometry, BoxGeometry, TorusGeometry });

/** World units travelled per full cycle of its stiff-legged walk. */
const STRIDE_LENGTH = 1.7;
const FULL_STRIDE_SPEED = 4;
const LEG_SWING = 0.55;
const ARM_SWING = 0.45;

/** Height above its base to float a skeleton's health bar: clear of the skull. */
export const SKELETON_HEALTH_BAR_HEIGHT = 2.15 as const satisfies number;

/**
 * A skeleton: bare bones risen from the grave — a ribcage of hoops round
 * a spine, a pelvis, long thigh and shin bones, gangly arms and a skull
 * with a cold blue glimmer in its sockets. It walks stiff-legged with its
 * speed, arms swinging opposite, and chatters its jaw and sways while it
 * stands. Every bone shares one material, so the whole of it flashes when
 * hit. Stands on the ground with its origin between its feet, facing +z
 * (the server's mob position convention).
 */
export default function SkeletonModel({ bodyMaterialRef, movementRef }: MobModelProps): ReactElement {
  const bone = useSharedMobMaterial(bodyMaterialRef, { color: BONE_COLOR, roughness: 0.75 });
  const leftLegRef = useRef<Group | null>(null);
  const rightLegRef = useRef<Group | null>(null);
  const leftShinRef = useRef<Group | null>(null);
  const rightShinRef = useRef<Group | null>(null);
  const leftArmRef = useRef<Group | null>(null);
  const rightArmRef = useRef<Group | null>(null);
  const torsoRef = useRef<Group | null>(null);
  const headRef = useRef<Group | null>(null);
  const jawRef = useRef<Group | null>(null);
  const gaitPhaseRef = useRef<number>(0);
  const idleOffsetRef = useRef<number>(Math.random() * Math.PI * 2);

  useFrame((state, delta) => {
    const speed: number = horizontalSpeed(movementRef?.current?.velocity);
    const phase: number = advanceGaitPhase(gaitPhaseRef.current, speed, delta, STRIDE_LENGTH);
    gaitPhaseRef.current = phase;
    const amplitude: number = gaitAmplitude(speed, FULL_STRIDE_SPEED);
    const time: number = state.clock.elapsedTime + idleOffsetRef.current;
    const swing: number = Math.sin(phase) * amplitude;
    if (leftLegRef.current) leftLegRef.current.rotation.x = -swing * LEG_SWING;
    if (rightLegRef.current) rightLegRef.current.rotation.x = swing * LEG_SWING;
    // Each knee bends as its leg swings through
    if (leftShinRef.current) leftShinRef.current.rotation.x = Math.max(0, Math.cos(phase)) * 0.7 * amplitude;
    if (rightShinRef.current) rightShinRef.current.rotation.x = Math.max(0, -Math.cos(phase)) * 0.7 * amplitude;
    if (leftArmRef.current) leftArmRef.current.rotation.x = swing * ARM_SWING;
    if (rightArmRef.current) rightArmRef.current.rotation.x = -swing * ARM_SWING;
    const torso = torsoRef.current;
    if (torso) {
      torso.position.y = Math.abs(Math.cos(phase)) * 0.04 * amplitude;
      torso.rotation.z = amplitude === 0 ? Math.sin(time * 0.9) * 0.03 : swing * 0.05;
    }
    const head = headRef.current;
    if (head) {
      head.rotation.y = easeToward(head.rotation.y, amplitude === 0 ? Math.sin(time * 0.5) * 0.4 : 0, delta, 0.4);
    }
    const jaw = jawRef.current;
    if (jaw) {
      // A rattling chatter now and then
      jaw.rotation.x = Math.max(0, Math.sin(time * 1.3)) * Math.abs(Math.sin(time * 18)) * 0.3;
    }
  });

  return (
    <group>
      <SkeletonLeg side={-1} legRef={leftLegRef} shinRef={leftShinRef} bone={bone} />
      <SkeletonLeg side={1} legRef={rightLegRef} shinRef={rightShinRef} bone={bone} />

      <group ref={torsoRef}>
        {/* Pelvis and spine */}
        <mesh position={[0, HIP_HEIGHT + 0.03, 0]} scale={[1, 0.55, 0.6]} material={bone}>
          <torusGeometry args={[0.13, 0.04, 6, 14]} />
        </mesh>
        <mesh position={[0, 1.25, -0.03]} material={bone}>
          <cylinderGeometry args={[0.028, 0.032, 0.6, 6]} />
        </mesh>
        {/* The ribcage: hoops of rib round the spine, and the breastbone */}
        {[
          [1.2, 0.13],
          [1.29, 0.15],
          [1.38, 0.16],
          [1.47, 0.15],
        ].map(([y, radius]) => (
          <mesh key={y} position={[0, y!, 0.02]} rotation={[Math.PI / 2, 0, 0]} scale={[1, 0.75, 1]} material={bone}>
            <torusGeometry args={[radius!, 0.019, 5, 16]} />
          </mesh>
        ))}
        <mesh position={[0, 1.35, 0.135]} material={bone}>
          <boxGeometry args={[0.04, 0.3, 0.025]} />
        </mesh>
        {/* Collarbones and the neck */}
        <mesh position={[0, SHOULDER_HEIGHT + 0.02, 0]} material={bone}>
          <boxGeometry args={[0.46, 0.04, 0.05]} />
        </mesh>
        <mesh position={[0, 1.62, 0]} material={bone}>
          <cylinderGeometry args={[0.024, 0.028, 0.12, 6]} />
        </mesh>
        <SkeletonArm side={-1} armRef={leftArmRef} bone={bone} />
        <SkeletonArm side={1} armRef={rightArmRef} bone={bone} />
        <SkeletonSkull headRef={headRef} jawRef={jawRef} bone={bone} />
      </group>
    </group>
  );
}
