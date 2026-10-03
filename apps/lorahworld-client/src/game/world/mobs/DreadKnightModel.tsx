"use client";

import { useRef, type ReactElement, type RefObject } from "react";
import { extend, useFrame } from "@react-three/fiber";
import {
  BoxGeometry,
  ConeGeometry,
  Mesh,
  MeshStandardMaterial,
  SphereGeometry,
  type Group,
} from "three";
import type { MobModelProps } from "./MobModelProps";
import { advanceGaitPhase, gaitAmplitude, horizontalSpeed } from "./animal-gait";
import useSharedMobMaterial from "./use-shared-mob-material";

extend({ Mesh, MeshStandardMaterial, BoxGeometry, ConeGeometry, SphereGeometry });

const PLATE_COLOR = "#26232a";
const TRIM_COLOR = "#7a1c22";
const STEEL_COLOR = "#9aa0a8";
const HELLFIRE_COLOR = "#ff3b2a";

const HIP_HEIGHT = 0.95;
const SHOULDER_HEIGHT = 1.62;
/** World units per full cycle of its heavy tread. */
const STRIDE_LENGTH = 1.8;
const FULL_STRIDE_SPEED = 3.8;
const LEG_SWING = 0.45;
const ARM_SWING = 0.25;

/** Height above its base to float a dread knight's health bar: clear of its helm's horns. */
export const DREAD_KNIGHT_HEALTH_BAR_HEIGHT = 2.45 as const satisfies number;

function KnightLeg({ side, legRef, plate }: { side: -1 | 1; legRef: RefObject<Group | null>; plate: MeshStandardMaterial }): ReactElement {
  return (
    <group ref={legRef} position={[side * 0.17, HIP_HEIGHT, 0]}>
      <mesh position={[0, -0.24, 0]} material={plate}>
        <boxGeometry args={[0.2, 0.46, 0.22]} />
      </mesh>
      <mesh position={[0, -0.47, 0.05]} material={plate}>
        <boxGeometry args={[0.16, 0.1, 0.16]} />
      </mesh>
      <mesh position={[0, -0.7, 0]} material={plate}>
        <boxGeometry args={[0.18, 0.4, 0.2]} />
      </mesh>
      {/* The sabaton, pointed toe forward */}
      <mesh position={[0, -0.9, 0.06]} material={plate}>
        <boxGeometry args={[0.2, 0.1, 0.34]} />
      </mesh>
    </group>
  );
}

/** The helm: a great helm with a slit of hellfire for a face, horns curving up from its sides. */
function KnightHelm({ plate, trim, hellfire }: { plate: MeshStandardMaterial; trim: MeshStandardMaterial; hellfire: MeshStandardMaterial }): ReactElement {
  return (
    <group position={[0, SHOULDER_HEIGHT + 0.22, 0.02]}>
      <mesh material={plate}>
        <boxGeometry args={[0.32, 0.38, 0.34]} />
      </mesh>
      <mesh position={[0, 0.21, 0]} material={trim}>
        <boxGeometry args={[0.06, 0.06, 0.36]} />
      </mesh>
      <mesh position={[0, 0.03, 0.172]} material={hellfire}>
        <boxGeometry args={[0.22, 0.035, 0.01]} />
      </mesh>
      {[-1, 1].map((side) => (
        <mesh key={side} position={[side * 0.22, 0.2, 0]} rotation={[0, 0, side * -0.6]} material={trim}>
          <coneGeometry args={[0.05, 0.3, 6]} />
        </mesh>
      ))}
    </group>
  );
}

/**
 * A dread knight: an empty suit of blackened plate trimmed in crimson —
 * great helm with a burning visor slit and horns, broad pauldrons, a tabard
 * — carrying a greatsword point-down in its right gauntlet. It tramps with
 * its speed (legs and arms swinging stiffly, the whole suit rocking) and
 * stands at guard, the hellfire in its helm pulsing. The plate shares one
 * material, so the whole suit flashes when hit. Origin on the ground
 * between its feet, facing +z.
 */
export default function DreadKnightModel({ bodyMaterialRef, movementRef }: MobModelProps): ReactElement {
  const plate = useSharedMobMaterial(bodyMaterialRef, { color: PLATE_COLOR, roughness: 0.45, metalness: 0.6, flatShading: true });
  const trim = useSharedMobMaterial(undefined, { color: TRIM_COLOR, roughness: 0.7, flatShading: true });
  const steel = useSharedMobMaterial(undefined, { color: STEEL_COLOR, roughness: 0.3, metalness: 0.8 });
  const hellfire = useSharedMobMaterial(undefined, { color: HELLFIRE_COLOR, emissive: HELLFIRE_COLOR, emissiveIntensity: 2 });
  const leftLegRef = useRef<Group | null>(null);
  const rightLegRef = useRef<Group | null>(null);
  const leftArmRef = useRef<Group | null>(null);
  const rightArmRef = useRef<Group | null>(null);
  const bodyRef = useRef<Group | null>(null);
  const gaitPhaseRef = useRef<number>(0);
  const pulseOffsetRef = useRef<number>(Math.random() * Math.PI * 2);

  useFrame((state, delta) => {
    const speed: number = horizontalSpeed(movementRef?.current?.velocity);
    const phase: number = advanceGaitPhase(gaitPhaseRef.current, speed, delta, STRIDE_LENGTH);
    gaitPhaseRef.current = phase;
    const swing: number = Math.sin(phase) * gaitAmplitude(speed, FULL_STRIDE_SPEED);
    if (leftLegRef.current) leftLegRef.current.rotation.x = swing * LEG_SWING;
    if (rightLegRef.current) rightLegRef.current.rotation.x = -swing * LEG_SWING;
    if (leftArmRef.current) leftArmRef.current.rotation.x = -swing * ARM_SWING;
    if (rightArmRef.current) rightArmRef.current.rotation.x = swing * ARM_SWING * 0.5;
    if (bodyRef.current) bodyRef.current.rotation.z = swing * 0.04;
    hellfire.emissiveIntensity = 1.6 + Math.sin(state.clock.elapsedTime * 2.2 + pulseOffsetRef.current) * 0.5;
  });

  return (
    <group>
      <KnightLeg side={-1} legRef={leftLegRef} plate={plate} />
      <KnightLeg side={1} legRef={rightLegRef} plate={plate} />
      <group ref={bodyRef}>
        {/* Tassets, the cuirass and the tabard hanging over them */}
        <mesh position={[0, HIP_HEIGHT + 0.02, 0]} material={plate}>
          <boxGeometry args={[0.5, 0.2, 0.32]} />
        </mesh>
        <mesh position={[0, 1.36, 0]} material={plate}>
          <boxGeometry args={[0.56, 0.56, 0.34]} />
        </mesh>
        <mesh position={[0, 1.15, 0.175]} material={trim}>
          <boxGeometry args={[0.24, 0.62, 0.02]} />
        </mesh>
        {/* Pauldrons */}
        {[-1, 1].map((side) => (
          <mesh key={side} position={[side * 0.36, SHOULDER_HEIGHT, 0]} scale={[1.1, 0.8, 1.1]} material={plate}>
            <sphereGeometry args={[0.16, 8, 6]} />
          </mesh>
        ))}
        <KnightHelm plate={plate} trim={trim} hellfire={hellfire} />
        {/* The left arm hangs, the right grips the greatsword point-down before it */}
        <group ref={leftArmRef} position={[-0.38, SHOULDER_HEIGHT - 0.06, 0]}>
          <mesh position={[0, -0.32, 0]} material={plate}>
            <boxGeometry args={[0.16, 0.6, 0.18]} />
          </mesh>
          <mesh position={[0, -0.66, 0.02]} material={plate}>
            <boxGeometry args={[0.15, 0.12, 0.17]} />
          </mesh>
        </group>
        <group ref={rightArmRef} position={[0.38, SHOULDER_HEIGHT - 0.06, 0]} rotation={[-0.45, 0, 0]}>
          <mesh position={[0, -0.32, 0]} material={plate}>
            <boxGeometry args={[0.16, 0.6, 0.18]} />
          </mesh>
          <group position={[0, -0.66, 0.04]} rotation={[0.45, 0, 0]}>
            <mesh material={plate}>
              <boxGeometry args={[0.15, 0.12, 0.17]} />
            </mesh>
            <mesh position={[0, 0.1, 0]} material={trim}>
              <boxGeometry args={[0.04, 0.2, 0.04]} />
            </mesh>
            <mesh position={[0, -0.04, 0]} material={steel}>
              <boxGeometry args={[0.3, 0.04, 0.05]} />
            </mesh>
            <mesh position={[0, -0.5, 0]} material={steel}>
              <boxGeometry args={[0.08, 0.88, 0.02]} />
            </mesh>
          </group>
        </group>
      </group>
    </group>
  );
}
