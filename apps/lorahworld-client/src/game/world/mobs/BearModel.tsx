"use client";

import { useRef, type ReactElement, type RefObject } from "react";
import { extend, useFrame } from "@react-three/fiber";
import {
  CylinderGeometry,
  Mesh,
  MeshStandardMaterial,
  SphereGeometry,
  type Group,
} from "three";
import type { MobModelProps } from "./MobModelProps";
import {
  advanceGaitPhase,
  easeToward,
  gaitAmplitude,
  horizontalSpeed,
} from "./animal-gait";
import { getBearPalette, type IBearPalette } from "./animal-palettes";

extend({ Mesh, MeshStandardMaterial, SphereGeometry, CylinderGeometry });

/** Hip height: the legs hang from here, their tops sunk into the belly. */
const LEG_LENGTH = 0.62;
/** World units travelled per full cycle of the lumbering walk. */
const STRIDE_LENGTH = 2;
/** Speed at which the legs swing through their full arc. */
const FULL_STRIDE_SPEED = 5;
/** How far a leg swings forward and back at a full stride (radians). */
const LEG_SWING = 0.5;
/** How far the head drops, nose to the ground, to root about (radians). */
const FORAGE_PITCH = 0.55;

/** Height above its base to float a bear's health bar: clear of the hump. */
export const BEAR_HEALTH_BAR_HEIGHT = 1.85 as const satisfies number;

/** One leg, pivoting at the hip; `phaseOffset` puts diagonal pairs in step. */
interface ILeg {
  x: number;
  z: number;
  phaseOffset: number;
}
const LEGS: readonly ILeg[] = [
  { x: -0.28, z: 0.42, phaseOffset: 0 },
  { x: 0.28, z: -0.42, phaseOffset: 0 },
  { x: 0.28, z: 0.42, phaseOffset: Math.PI },
  { x: -0.28, z: -0.42, phaseOffset: Math.PI },
];

function BearLeg({
  leg,
  legRef,
  palette,
}: {
  leg: ILeg;
  legRef: RefObject<Group | null>;
  palette: IBearPalette;
}): ReactElement {
  return (
    <group ref={legRef} position={[leg.x, LEG_LENGTH, leg.z]}>
      <mesh position={[0, -LEG_LENGTH / 2, 0]}>
        <cylinderGeometry args={[0.18, 0.15, LEG_LENGTH, 8]} />
        <meshStandardMaterial color={palette.fur} roughness={0.95} />
      </mesh>
      {/* A broad paw, reaching a little forward */}
      <mesh position={[0, -LEG_LENGTH + 0.05, 0.05]} scale={[1, 0.55, 1.3]}>
        <sphereGeometry args={[0.16, 10, 8]} />
        <meshStandardMaterial color={palette.paw} roughness={0.9} />
      </mesh>
    </group>
  );
}

/** The head on its thick neck, pivoting at the shoulders. */
function BearHead({
  headRef,
  palette,
}: {
  headRef: RefObject<Group | null>;
  palette: IBearPalette;
}): ReactElement {
  return (
    <group ref={headRef} position={[0, 1.02, 0.7]}>
      <mesh position={[0, 0, 0.02]} scale={[1, 0.95, 1.1]}>
        <sphereGeometry args={[0.3, 12, 10]} />
        <meshStandardMaterial color={palette.fur} roughness={0.95} />
      </mesh>
      <mesh position={[0, 0.02, 0.28]} scale={[1, 0.92, 1.05]}>
        <sphereGeometry args={[0.27, 14, 12]} />
        <meshStandardMaterial color={palette.fur} roughness={0.95} />
      </mesh>
      {/* Snout and a broad dark nose */}
      <mesh position={[0, -0.07, 0.52]} scale={[0.85, 0.75, 1.35]}>
        <sphereGeometry args={[0.14, 12, 10]} />
        <meshStandardMaterial color={palette.muzzle} roughness={0.9} />
      </mesh>
      <mesh position={[0, -0.03, 0.69]} scale={[1.2, 0.8, 0.8]}>
        <sphereGeometry args={[0.055, 8, 6]} />
        <meshStandardMaterial color={palette.nose} roughness={0.4} />
      </mesh>
      {[-1, 1].map((side) => (
        <group key={side}>
          {/* Small eyes, and round ears high on the head */}
          <mesh position={[side * 0.12, 0.09, 0.5]}>
            <sphereGeometry args={[0.03, 6, 6]} />
            <meshStandardMaterial color={palette.eye} roughness={0.3} />
          </mesh>
          <mesh position={[side * 0.19, 0.24, 0.22]} scale={[1, 1, 0.55]}>
            <sphereGeometry args={[0.085, 8, 6]} />
            <meshStandardMaterial color={palette.fur} roughness={0.95} />
          </mesh>
        </group>
      ))}
    </group>
  );
}

/**
 * A bear: a heavy body with a shoulder hump on four thick legs, a round
 * head with small ears and a pale snout, in the coat of its variant
 * (brown, black, cinnamon or a white spirit bear; `BEAR_PALETTES`). It
 * lumbers along with its speed (diagonal legs in step, swaying and bobbing
 * as it goes, head low at a charge) and, standing still, roots about with
 * its nose to the ground, swinging its head to sniff. Sits on the ground
 * with its origin between its paws, facing +z (the server's mob position
 * convention).
 */
export default function BearModel({
  bodyMaterialRef,
  movementRef,
  variant_id,
}: MobModelProps): ReactElement {
  const palette: IBearPalette = getBearPalette(variant_id);
  const legRefs = [
    useRef<Group | null>(null),
    useRef<Group | null>(null),
    useRef<Group | null>(null),
    useRef<Group | null>(null),
  ];
  const bodyRef = useRef<Group | null>(null);
  const headRef = useRef<Group | null>(null);
  const gaitPhaseRef = useRef<number>(0);
  // Desynchronize foraging between bears
  const sniffOffsetRef = useRef<number>(Math.random() * Math.PI * 2);

  useFrame((state, delta) => {
    const speed: number = horizontalSpeed(movementRef?.current?.velocity);
    const phase: number = advanceGaitPhase(gaitPhaseRef.current, speed, delta, STRIDE_LENGTH);
    gaitPhaseRef.current = phase;
    const amplitude: number = gaitAmplitude(speed, FULL_STRIDE_SPEED);
    LEGS.forEach((leg, index) => {
      const legGroup = legRefs[index]?.current;
      if (legGroup) {
        legGroup.rotation.x = Math.sin(phase + leg.phaseOffset) * LEG_SWING * amplitude;
      }
    });
    const body = bodyRef.current;
    if (body) {
      body.position.y = Math.abs(Math.sin(phase)) * 0.05 * amplitude;
      body.rotation.z = Math.sin(phase) * 0.06 * amplitude;
    }
    const head = headRef.current;
    if (head) {
      // Rooting about while it stands still (only in the game: the wiki
      // preview has no movement and holds its head up), glancing up now
      // and then; head low and bobbing on the move
      const time: number = state.clock.elapsedTime + sniffOffsetRef.current;
      const foraging: boolean = !!movementRef && amplitude === 0 && Math.sin(time * 0.4) < 0.5;
      const pitch: number =
        amplitude > 0
          ? 0.15 * amplitude + Math.sin(phase * 2) * 0.05 * amplitude
          : foraging
            ? FORAGE_PITCH
            : 0;
      const yaw: number = foraging ? Math.sin(time * 0.9) * 0.3 : 0;
      head.rotation.x = easeToward(head.rotation.x, pitch, delta, 0.3);
      head.rotation.y = easeToward(head.rotation.y, yaw, delta, 0.3);
    }
  });

  return (
    <group>
      {LEGS.map((leg, index) => (
        <BearLeg key={index} leg={leg} legRef={legRefs[index]!} palette={palette} />
      ))}

      <group ref={bodyRef}>
        {/* The barrel of a body, a shoulder hump, the chest and the rump */}
        <mesh position={[0, 0.9, -0.02]} scale={[0.95, 0.85, 1.35]}>
          <sphereGeometry args={[0.5, 18, 14]} />
          <meshStandardMaterial ref={bodyMaterialRef} color={palette.fur} roughness={0.95} />
        </mesh>
        <mesh position={[0, 1.18, 0.28]} scale={[1.15, 0.8, 1.1]}>
          <sphereGeometry args={[0.34, 14, 10]} />
          <meshStandardMaterial color={palette.fur} roughness={0.95} />
        </mesh>
        <mesh position={[0, 0.84, 0.42]}>
          <sphereGeometry args={[0.38, 14, 10]} />
          <meshStandardMaterial color={palette.fur} roughness={0.95} />
        </mesh>
        <mesh position={[0, 0.94, -0.42]} scale={[1.05, 0.95, 1]}>
          <sphereGeometry args={[0.44, 14, 10]} />
          <meshStandardMaterial color={palette.fur} roughness={0.95} />
        </mesh>
        {/* A stub of a tail */}
        <mesh position={[0, 1.04, -0.76]}>
          <sphereGeometry args={[0.08, 8, 6]} />
          <meshStandardMaterial color={palette.fur} roughness={0.95} />
        </mesh>
        <BearHead headRef={headRef} palette={palette} />
      </group>
    </group>
  );
}
