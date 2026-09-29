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
import { DEER_BODY_SCALE } from "@lorahworld/common/Combat";
import type { MobModelProps } from "./MobModelProps";
import {
  advanceGaitPhase,
  easeToward,
  gaitAmplitude,
  horizontalSpeed,
} from "./animal-gait";

extend({ Mesh, MeshStandardMaterial, SphereGeometry, CylinderGeometry, ConeGeometry });

const COAT_COLOR = "#9a6a3f";
const BELLY_COLOR = "#d4b48c";
const TAIL_COLOR = "#f3ede2";
const HOOF_COLOR = "#2e2219";
const ANTLER_COLOR = "#e3d3b0";
const EYE_COLOR = "#120d0a";

/**
 * Hip height: the legs hang from here to the ground, their tops sunk into
 * the barrel so they meet its curved underside. The model's measurements
 * are all in its own units, drawn `DEER_BODY_SCALE` times as big in the
 * world (the common package scales the deer's hitbox by the same factor).
 */
const LEG_LENGTH = 0.9;
/**
 * World units travelled per full cycle of the trot: the model's own stride,
 * lengthened with its drawn size so the hooves keep pace with the ground.
 */
const STRIDE_LENGTH = 1.6 * DEER_BODY_SCALE;
/** Speed at which the legs swing through their full arc. */
const FULL_STRIDE_SPEED = 4;
/** How far a leg swings forward and back at a full stride (radians). */
const LEG_SWING = 0.55;
/** How far the neck bows forward to graze (radians). */
const GRAZE_PITCH = 1.7;

/** One leg, pivoting at the hip; `phaseOffset` puts diagonal pairs in step. */
interface ILeg {
  x: number;
  z: number;
  phaseOffset: number;
}
const LEGS: readonly ILeg[] = [
  { x: -0.14, z: 0.32, phaseOffset: 0 },
  { x: 0.14, z: -0.32, phaseOffset: 0 },
  { x: 0.14, z: 0.32, phaseOffset: Math.PI },
  { x: -0.14, z: -0.32, phaseOffset: Math.PI },
];

function DeerLeg({
  leg,
  legRef,
}: {
  leg: ILeg;
  legRef: RefObject<Group | null>;
}): ReactElement {
  return (
    <group ref={legRef} position={[leg.x, LEG_LENGTH, leg.z]}>
      <mesh position={[0, -LEG_LENGTH / 2, 0]}>
        <cylinderGeometry args={[0.07, 0.03, LEG_LENGTH, 6]} />
        <meshStandardMaterial color={COAT_COLOR} roughness={0.85} />
      </mesh>
      <mesh position={[0, -LEG_LENGTH + 0.03, 0]}>
        <cylinderGeometry args={[0.034, 0.04, 0.06, 6]} />
        <meshStandardMaterial color={HOOF_COLOR} roughness={0.6} />
      </mesh>
    </group>
  );
}

/** One antler: a beam sweeping up and out, with two tines off its front. */
function Antler({ side }: { side: 1 | -1 }): ReactElement {
  return (
    <group position={[side * 0.06, 0.58, 0.2]} rotation={[-0.25, 0, -side * 0.5]}>
      <mesh position={[0, 0.15, 0]}>
        <cylinderGeometry args={[0.012, 0.02, 0.3, 5]} />
        <meshStandardMaterial color={ANTLER_COLOR} roughness={0.7} />
      </mesh>
      <mesh position={[0, 0.14, 0.05]} rotation={[0.8, 0, 0]}>
        <cylinderGeometry args={[0.008, 0.013, 0.13, 5]} />
        <meshStandardMaterial color={ANTLER_COLOR} roughness={0.7} />
      </mesh>
      <mesh position={[0, 0.26, 0.04]} rotation={[0.6, 0, 0]}>
        <cylinderGeometry args={[0.007, 0.011, 0.11, 5]} />
        <meshStandardMaterial color={ANTLER_COLOR} roughness={0.7} />
      </mesh>
    </group>
  );
}

/**
 * A deer: a tawny body on four slender legs, a long neck, antlers and a
 * white tail. It trots with its speed (diagonal legs in step) and, standing
 * still, bows its neck to graze — lifting its head now and then to look
 * around. Sits on the ground with its origin between its hooves, facing +z
 * (the server's mob position convention), scaled up by `DEER_BODY_SCALE`.
 */
export default function DeerModel({
  bodyMaterialRef,
  movementRef,
}: MobModelProps): ReactElement {
  const legRefs = [
    useRef<Group | null>(null),
    useRef<Group | null>(null),
    useRef<Group | null>(null),
    useRef<Group | null>(null),
  ];
  const neckRef = useRef<Group | null>(null);
  const gaitPhaseRef = useRef<number>(0);
  // Desynchronize grazing between deer
  const lookOffsetRef = useRef<number>(Math.random() * Math.PI * 2);

  useFrame((state, delta) => {
    const speed: number = horizontalSpeed(movementRef?.current?.velocity);
    gaitPhaseRef.current = advanceGaitPhase(gaitPhaseRef.current, speed, delta, STRIDE_LENGTH);
    const amplitude: number = gaitAmplitude(speed, FULL_STRIDE_SPEED);
    LEGS.forEach((leg, index) => {
      const legGroup = legRefs[index]?.current;
      if (legGroup) {
        legGroup.rotation.x =
          Math.sin(gaitPhaseRef.current + leg.phaseOffset) * LEG_SWING * amplitude;
      }
    });
    const neck = neckRef.current;
    if (neck) {
      // Grazing while it stands still (only in the game: the wiki preview
      // has no movement and stands tall), glancing up every so often
      const lookingUp: boolean =
        Math.sin(state.clock.elapsedTime * 0.5 + lookOffsetRef.current) > 0.6;
      const grazing: boolean = !!movementRef && amplitude === 0 && !lookingUp;
      neck.rotation.x = easeToward(neck.rotation.x, grazing ? GRAZE_PITCH : 0, delta, 0.35);
    }
  });

  return (
    <group scale={DEER_BODY_SCALE}>
      {LEGS.map((leg, index) => (
        <DeerLeg key={index} leg={leg} legRef={legRefs[index]!} />
      ))}

      {/* Barrel of a body, with a paler belly under it */}
      <mesh position={[0, 0.98, 0]} scale={[0.72, 0.78, 1.45]}>
        <sphereGeometry args={[0.34, 16, 12]} />
        <meshStandardMaterial ref={bodyMaterialRef} color={COAT_COLOR} roughness={0.8} />
      </mesh>
      <mesh position={[0, 0.9, 0]} scale={[0.66, 0.6, 1.3]}>
        <sphereGeometry args={[0.3, 12, 10]} />
        <meshStandardMaterial color={BELLY_COLOR} roughness={0.85} />
      </mesh>
      {/* White scut of a tail */}
      <mesh position={[0, 1.1, -0.5]}>
        <sphereGeometry args={[0.07, 8, 6]} />
        <meshStandardMaterial color={TAIL_COLOR} roughness={0.9} />
      </mesh>

      {/* Neck and head, pivoting at the shoulders to graze */}
      <group ref={neckRef} position={[0, 1.02, 0.42]}>
        <mesh position={[0, 0.2, 0.08]} rotation={[0.4, 0, 0]}>
          <cylinderGeometry args={[0.08, 0.12, 0.46, 8]} />
          <meshStandardMaterial color={COAT_COLOR} roughness={0.8} />
        </mesh>
        <mesh position={[0, 0.46, 0.2]} scale={[0.85, 0.85, 1.2]}>
          <sphereGeometry args={[0.13, 12, 10]} />
          <meshStandardMaterial color={COAT_COLOR} roughness={0.8} />
        </mesh>
        {/* Muzzle and a dark nose */}
        <mesh position={[0, 0.41, 0.35]} scale={[0.8, 0.75, 1.3]}>
          <sphereGeometry args={[0.075, 10, 8]} />
          <meshStandardMaterial color={BELLY_COLOR} roughness={0.8} />
        </mesh>
        <mesh position={[0, 0.42, 0.44]}>
          <sphereGeometry args={[0.028, 6, 6]} />
          <meshStandardMaterial color={HOOF_COLOR} roughness={0.4} />
        </mesh>
        {/* Eyes */}
        <mesh position={[-0.09, 0.5, 0.28]}>
          <sphereGeometry args={[0.022, 6, 6]} />
          <meshStandardMaterial color={EYE_COLOR} roughness={0.3} />
        </mesh>
        <mesh position={[0.09, 0.5, 0.28]}>
          <sphereGeometry args={[0.022, 6, 6]} />
          <meshStandardMaterial color={EYE_COLOR} roughness={0.3} />
        </mesh>
        {/* Ears, splayed out sideways */}
        <mesh position={[-0.13, 0.55, 0.14]} rotation={[0, 0, 1.0]} scale={[1, 1, 0.5]}>
          <coneGeometry args={[0.045, 0.14, 6]} />
          <meshStandardMaterial color={COAT_COLOR} roughness={0.8} />
        </mesh>
        <mesh position={[0.13, 0.55, 0.14]} rotation={[0, 0, -1.0]} scale={[1, 1, 0.5]}>
          <coneGeometry args={[0.045, 0.14, 6]} />
          <meshStandardMaterial color={COAT_COLOR} roughness={0.8} />
        </mesh>
        <Antler side={-1} />
        <Antler side={1} />
      </group>
    </group>
  );
}
