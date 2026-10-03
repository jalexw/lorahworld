"use client";

import { useRef, type ReactElement, type RefObject } from "react";
import { extend, useFrame } from "@react-three/fiber";
import {
  BoxGeometry,
  DodecahedronGeometry,
  Mesh,
  MeshStandardMaterial,
  type Group,
} from "three";
import type { MobModelProps } from "./MobModelProps";
import { advanceGaitPhase, gaitAmplitude, horizontalSpeed } from "./animal-gait";
import useSharedMobMaterial from "./use-shared-mob-material";

extend({ Mesh, MeshStandardMaterial, BoxGeometry, DodecahedronGeometry });

const STONE_COLOR = "#8b8a82";
const MOSS_COLOR = "#4e6a33";
const RUNE_COLOR = "#ffae3c";

const HIP_HEIGHT = 0.72;
const SHOULDER_HEIGHT = 1.78;
/** World units per full cycle of its ponderous stride. */
const STRIDE_LENGTH = 2.2;
const FULL_STRIDE_SPEED = 2.8;
const LEG_SWING = 0.35;
const ARM_SWING = 0.3;

/** Height above its base to float a golem's health bar: clear of its shoulders. */
export const STONE_GOLEM_HEALTH_BAR_HEIGHT = 2.75 as const satisfies number;

/** A stubby leg of stacked stone, pivoting at the hip. */
function GolemLeg({
  side,
  legRef,
  stone,
}: {
  side: -1 | 1;
  legRef: RefObject<Group | null>;
  stone: MeshStandardMaterial;
}): ReactElement {
  return (
    <group ref={legRef} position={[side * 0.32, HIP_HEIGHT, 0]}>
      <mesh position={[0, -0.32, 0]} material={stone}>
        <boxGeometry args={[0.4, 0.6, 0.44]} />
      </mesh>
      <mesh position={[0, -0.65, 0.08]} material={stone}>
        <boxGeometry args={[0.46, 0.16, 0.6]} />
      </mesh>
    </group>
  );
}

/** A long arm ending in a boulder of a fist, hanging nearly to the ground. */
function GolemArm({
  side,
  armRef,
  stone,
}: {
  side: -1 | 1;
  armRef: RefObject<Group | null>;
  stone: MeshStandardMaterial;
}): ReactElement {
  return (
    <group ref={armRef} position={[side * 0.78, SHOULDER_HEIGHT, 0]} rotation={[0, 0, side * 0.1]}>
      <mesh position={[0, -0.3, 0]} rotation={[0.1, 0.2, 0.05]} material={stone}>
        <boxGeometry args={[0.32, 0.58, 0.34]} />
      </mesh>
      <mesh position={[0, -0.82, 0.04]} rotation={[-0.08, -0.15, 0]} material={stone}>
        <boxGeometry args={[0.38, 0.52, 0.4]} />
      </mesh>
      <mesh position={[0, -1.2, 0.06]} material={stone}>
        <dodecahedronGeometry args={[0.27, 0]} />
      </mesh>
    </group>
  );
}

/** The glowing rune carved into its chest, and its burning eyes. */
function GolemRunes(): ReactElement {
  const strokes: readonly [x: number, y: number, w: number, h: number][] = [
    [0, 1.42, 0.05, 0.42],
    [-0.13, 1.5, 0.22, 0.05],
    [0.13, 1.34, 0.22, 0.05],
    [-0.22, 1.42, 0.05, 0.2],
    [0.22, 1.42, 0.05, 0.2],
  ];
  return (
    <>
      {strokes.map(([x, y, w, h]) => (
        <mesh key={`${x},${y}`} position={[x, y, 0.37]}>
          <boxGeometry args={[w, h, 0.02]} />
          <meshStandardMaterial color={RUNE_COLOR} emissive={RUNE_COLOR} emissiveIntensity={1.3} />
        </mesh>
      ))}
      {[-1, 1].map((side) => (
        <mesh key={side} position={[side * 0.1, 2.06, 0.29]}>
          <boxGeometry args={[0.09, 0.045, 0.02]} />
          <meshStandardMaterial color={RUNE_COLOR} emissive={RUNE_COLOR} emissiveIntensity={1.8} />
        </mesh>
      ))}
    </>
  );
}

/**
 * A stone golem: a hulk of rough-hewn blocks — a broad chest cut with a
 * glowing rune, boulders for shoulders, a small head sunk between them
 * with two slits of fire for eyes, moss grown over its top, and long arms
 * ending in boulder fists that hang almost to the ground. It plods with
 * its speed, swaying from leg to leg with its arms swinging, and stands
 * still as a statue but for the slow heave of its chest. Every stone
 * shares one material, so the whole of it flashes when hit. Origin on
 * the ground between its feet, facing +z (the server's mob position
 * convention).
 */
export default function StoneGolemModel({ bodyMaterialRef, movementRef }: MobModelProps): ReactElement {
  const stone = useSharedMobMaterial(bodyMaterialRef, { color: STONE_COLOR, roughness: 1, flatShading: true });
  const moss = useSharedMobMaterial(undefined, { color: MOSS_COLOR, roughness: 1, flatShading: true });
  const leftLegRef = useRef<Group | null>(null);
  const rightLegRef = useRef<Group | null>(null);
  const leftArmRef = useRef<Group | null>(null);
  const rightArmRef = useRef<Group | null>(null);
  const bodyRef = useRef<Group | null>(null);
  const gaitPhaseRef = useRef<number>(0);
  const breathOffsetRef = useRef<number>(Math.random() * Math.PI * 2);

  useFrame((state, delta) => {
    const speed: number = horizontalSpeed(movementRef?.current?.velocity);
    const phase: number = advanceGaitPhase(gaitPhaseRef.current, speed, delta, STRIDE_LENGTH);
    gaitPhaseRef.current = phase;
    const amplitude: number = gaitAmplitude(speed, FULL_STRIDE_SPEED);
    const swing: number = Math.sin(phase) * amplitude;
    if (leftLegRef.current) leftLegRef.current.rotation.x = -swing * LEG_SWING;
    if (rightLegRef.current) rightLegRef.current.rotation.x = swing * LEG_SWING;
    if (leftArmRef.current) leftArmRef.current.rotation.x = swing * ARM_SWING;
    if (rightArmRef.current) rightArmRef.current.rotation.x = -swing * ARM_SWING;
    const body = bodyRef.current;
    if (body) {
      const breath: number = Math.sin(state.clock.elapsedTime * 0.8 + breathOffsetRef.current);
      body.position.y = Math.abs(Math.cos(phase)) * 0.06 * amplitude + breath * 0.012;
      // Rolling from one leg onto the other
      body.rotation.z = swing * 0.07;
    }
  });

  return (
    <group>
      <GolemLeg side={-1} legRef={leftLegRef} stone={stone} />
      <GolemLeg side={1} legRef={rightLegRef} stone={stone} />

      <group ref={bodyRef}>
        {/* Hips, the great chest and its stone shoulders */}
        <mesh position={[0, 0.85, 0]} material={stone}>
          <boxGeometry args={[0.9, 0.36, 0.6]} />
        </mesh>
        <mesh position={[0, 1.42, 0.02]} rotation={[0.06, 0, 0]} material={stone}>
          <boxGeometry args={[1.2, 0.9, 0.7]} />
        </mesh>
        {[-1, 1].map((side) => (
          <mesh key={side} position={[side * 0.7, SHOULDER_HEIGHT + 0.05, 0]} material={stone}>
            <dodecahedronGeometry args={[0.34, 0]} />
          </mesh>
        ))}
        {/* The head, sunk low between the shoulders */}
        <mesh position={[0, 2.05, 0.08]} material={stone}>
          <boxGeometry args={[0.44, 0.36, 0.4]} />
        </mesh>
        {/* Moss on the head and one shoulder */}
        <mesh position={[0, 2.24, 0.06]} material={moss}>
          <boxGeometry args={[0.36, 0.04, 0.3]} />
        </mesh>
        <mesh position={[-0.72, SHOULDER_HEIGHT + 0.33, -0.02]} scale={[1, 0.35, 1]} material={moss}>
          <dodecahedronGeometry args={[0.22, 0]} />
        </mesh>
        <GolemRunes />
        <GolemArm side={-1} armRef={leftArmRef} stone={stone} />
        <GolemArm side={1} armRef={rightArmRef} stone={stone} />
      </group>
    </group>
  );
}
