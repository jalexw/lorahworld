"use client";

import { useRef, type ReactElement, type RefObject } from "react";
import { extend, useFrame } from "@react-three/fiber";
import {
  ConeGeometry,
  CylinderGeometry,
  Mesh,
  MeshStandardMaterial,
  SphereGeometry,
  type Group,
} from "three";
import type { MobModelProps } from "./MobModelProps";
import { advanceGaitPhase, gaitAmplitude, horizontalSpeed } from "./animal-gait";
import useSharedMobMaterial from "./use-shared-mob-material";

extend({ Mesh, MeshStandardMaterial, SphereGeometry, CylinderGeometry, ConeGeometry });

const HIDE_COLOR = "#2a1b1c";
const EMBER_COLOR = "#ff6a1f";

/** Hip height: the legs hang from here. */
const LEG_LENGTH = 0.48;
/** World units per full cycle of its loping run. */
const STRIDE_LENGTH = 1.7;
const FULL_STRIDE_SPEED = 7;
const LEG_SWING = 0.7;

/** Height above its base to float a hellhound's health bar: clear of its flaming mane. */
export const HELLHOUND_HEALTH_BAR_HEIGHT = 1.35 as const satisfies number;

interface ILeg {
  x: number;
  z: number;
  phaseOffset: number;
}
const LEGS: readonly ILeg[] = [
  { x: -0.15, z: 0.34, phaseOffset: 0 },
  { x: 0.15, z: -0.34, phaseOffset: 0 },
  { x: 0.15, z: 0.34, phaseOffset: Math.PI },
  { x: -0.15, z: -0.34, phaseOffset: Math.PI },
];

/** The flames along its back, from the neck to the rump: [z, height]. */
const MANE: readonly [number, number][] = [
  [0.34, 0.26],
  [0.2, 0.3],
  [0.05, 0.24],
  [-0.1, 0.2],
  [-0.24, 0.16],
];

function HoundLeg({ leg, legRef, hide }: { leg: ILeg; legRef: RefObject<Group | null>; hide: MeshStandardMaterial }): ReactElement {
  return (
    <group ref={legRef} position={[leg.x, LEG_LENGTH, leg.z]}>
      <mesh position={[0, -LEG_LENGTH / 2, 0]} material={hide}>
        <cylinderGeometry args={[0.07, 0.05, LEG_LENGTH, 6]} />
      </mesh>
      <mesh position={[0, -LEG_LENGTH + 0.03, 0.04]} scale={[1, 0.6, 1.4]} material={hide}>
        <sphereGeometry args={[0.065, 6, 5]} />
      </mesh>
    </group>
  );
}

/**
 * A hellhound: a lean, sooty hound on long thin legs, a mane of flame
 * licking along its back, embers for eyes, its jaws hanging open on a glow
 * in its throat and its tail ending in a flame. It lopes with its speed
 * (diagonal legs in step, its body rocking, head low and thrust forward at
 * a run) and, standing still, pants, its flames flickering. Every part of
 * its hide shares one material, so it all flashes when hit; the flames
 * share another. Origin on the ground between its paws, facing +z.
 */
export default function HellhoundModel({ bodyMaterialRef, movementRef }: MobModelProps): ReactElement {
  const hide = useSharedMobMaterial(bodyMaterialRef, { color: HIDE_COLOR, roughness: 0.9, flatShading: true });
  const ember = useSharedMobMaterial(undefined, {
    color: EMBER_COLOR,
    emissive: EMBER_COLOR,
    emissiveIntensity: 1.6,
    flatShading: true,
  });
  const legRefs = [useRef<Group | null>(null), useRef<Group | null>(null), useRef<Group | null>(null), useRef<Group | null>(null)];
  const bodyRef = useRef<Group | null>(null);
  const headRef = useRef<Group | null>(null);
  const maneRef = useRef<Group | null>(null);
  const gaitPhaseRef = useRef<number>(0);
  const flickerOffsetRef = useRef<number>(Math.random() * Math.PI * 2);

  useFrame((state, delta) => {
    const speed: number = horizontalSpeed(movementRef?.current?.velocity);
    const phase: number = advanceGaitPhase(gaitPhaseRef.current, speed, delta, STRIDE_LENGTH);
    gaitPhaseRef.current = phase;
    const amplitude: number = gaitAmplitude(speed, FULL_STRIDE_SPEED);
    LEGS.forEach((leg, index) => {
      const ref = legRefs[index]!.current;
      if (ref) ref.rotation.x = Math.sin(phase + leg.phaseOffset) * LEG_SWING * amplitude;
    });
    const time: number = state.clock.elapsedTime + flickerOffsetRef.current;
    if (bodyRef.current) {
      bodyRef.current.position.y = Math.abs(Math.sin(phase)) * 0.06 * amplitude + Math.sin(time * 9) * 0.006 * (1 - amplitude);
      bodyRef.current.rotation.x = Math.sin(phase * 2) * 0.05 * amplitude;
    }
    if (headRef.current) headRef.current.rotation.x = 0.25 * amplitude;
    if (maneRef.current) maneRef.current.scale.y = 1 + Math.sin(time * 14) * 0.12;
  });

  return (
    <group>
      {LEGS.map((leg, index) => (
        <HoundLeg key={index} leg={leg} legRef={legRefs[index]!} hide={hide} />
      ))}
      <group ref={bodyRef}>
        {/* A deep chest tapering to a tucked waist */}
        <mesh position={[0, 0.64, 0.14]} scale={[0.75, 0.85, 1.25]} material={hide}>
          <sphereGeometry args={[0.24, 10, 8]} />
        </mesh>
        <mesh position={[0, 0.62, -0.22]} scale={[0.65, 0.7, 1.1]} material={hide}>
          <sphereGeometry args={[0.2, 10, 8]} />
        </mesh>
        <group ref={maneRef} position={[0, 0.8, 0]}>
          {MANE.map(([z, height]) => (
            <mesh key={z} position={[0, height / 2 - 0.02, z]} rotation={[-0.35, 0, 0]} material={ember}>
              <coneGeometry args={[0.06, height, 5]} />
            </mesh>
          ))}
        </group>
        {/* The tail, its tip aflame */}
        <mesh position={[0, 0.72, -0.48]} rotation={[-0.9, 0, 0]} material={hide}>
          <cylinderGeometry args={[0.025, 0.04, 0.32, 5]} />
        </mesh>
        <mesh position={[0, 0.86, -0.6]} rotation={[-0.9, 0, 0]} material={ember}>
          <coneGeometry args={[0.05, 0.16, 5]} />
        </mesh>
        <group ref={headRef} position={[0, 0.84, 0.42]}>
          <mesh position={[0, 0.02, 0.06]} scale={[0.8, 0.85, 1]} material={hide}>
            <sphereGeometry args={[0.15, 10, 8]} />
          </mesh>
          {/* The long muzzle, its jaw hanging open on the fire in its throat */}
          <mesh position={[0, -0.01, 0.24]} scale={[0.6, 0.55, 1.4]} material={hide}>
            <sphereGeometry args={[0.1, 8, 6]} />
          </mesh>
          <mesh position={[0, -0.09, 0.2]} rotation={[0.35, 0, 0]} scale={[0.5, 0.3, 1.2]} material={hide}>
            <sphereGeometry args={[0.09, 8, 6]} />
          </mesh>
          <mesh position={[0, -0.05, 0.22]} material={ember}>
            <sphereGeometry args={[0.04, 6, 5]} />
          </mesh>
          {[-1, 1].map((side) => (
            <group key={side}>
              <mesh position={[side * 0.07, 0.07, 0.17]} material={ember}>
                <sphereGeometry args={[0.025, 6, 5]} />
              </mesh>
              {/* Swept-back pointed ears */}
              <mesh position={[side * 0.08, 0.16, 0]} rotation={[-0.5, 0, side * -0.25]} material={hide}>
                <coneGeometry args={[0.045, 0.16, 4]} />
              </mesh>
            </group>
          ))}
        </group>
      </group>
    </group>
  );
}
