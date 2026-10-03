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
import {
  advanceGaitPhase,
  easeToward,
  gaitAmplitude,
  horizontalSpeed,
} from "./animal-gait";
import { getMountainGoatPalette, type IMountainGoatPalette } from "./animal-palettes";
import { QUADRUPED_LEG_CORNERS, quadrupedLegPhaseOffset } from "./quadruped-gait";
import { sideViewSegmentBetween, type ISideViewSegment } from "./limb-segment";

extend({ Mesh, MeshStandardMaterial, SphereGeometry, CylinderGeometry, ConeGeometry });

/** Hip height: the legs hang from here, their tops sunk into the body. */
const LEG_LENGTH = 0.52;
/** World units travelled per full cycle of the bounding gait. */
const STRIDE_LENGTH = 1.4;
/** Speed at which the legs swing through their full arc. */
const FULL_STRIDE_SPEED = 4;
const LEG_SWING = 0.6;
/** How far the body rocks, front up then hind up, with each bound (radians). */
const BOUND_ROCK = 0.08;
/** How high each bound springs it off the ground. */
const BOUND_SPRING = 0.05;
/** How far it turns its head to look about it standing still (radians). */
const LOOK_YAW = 0.6;

/** Height above its base to float a mountain goat's health bar: clear of its horns. */
export const MOUNTAIN_GOAT_HEALTH_BAR_HEIGHT = 1.6 as const satisfies number;

/** Where each leg hangs, and its phase in the bound (front pair, then hind pair). */
const LEGS = QUADRUPED_LEG_CORNERS.map((corner) => ({
  x: corner.side * 0.13,
  z: corner.front ? 0.24 : -0.24,
  phaseOffset: quadrupedLegPhaseOffset("bound", corner),
}));

/** A horn rises from the crown and sweeps back: joints in [y, z], radius tapering to the tip. */
const HORN_JOINTS = [
  [0, 0],
  [0.1, -0.02],
  [0.17, -0.08],
  [0.2, -0.16],
] as const satisfies readonly (readonly [number, number])[];
const HORN_SEGMENTS: readonly { segment: ISideViewSegment; radius: number }[] = HORN_JOINTS.slice(1).map(
  (joint, index) => ({
    segment: sideViewSegmentBetween(HORN_JOINTS[index]!, joint),
    radius: 0.026 - index * 0.007,
  }),
);

function GoatLeg({
  x,
  z,
  legRef,
  palette,
}: {
  x: number;
  z: number;
  legRef: RefObject<Group | null>;
  palette: IMountainGoatPalette;
}): ReactElement {
  return (
    <group ref={legRef} position={[x, LEG_LENGTH, z]}>
      {/* The long hair of its "pantaloons" over the upper leg */}
      <mesh position={[0, -0.13, 0]}>
        <cylinderGeometry args={[0.08, 0.065, 0.3, 7]} />
        <meshStandardMaterial color={palette.shag} roughness={1} />
      </mesh>
      <mesh position={[0, -LEG_LENGTH / 2 - 0.05, 0]}>
        <cylinderGeometry args={[0.045, 0.033, LEG_LENGTH - 0.1, 6]} />
        <meshStandardMaterial color={palette.coat} roughness={0.9} />
      </mesh>
      <mesh position={[0, -LEG_LENGTH + 0.025, 0]}>
        <cylinderGeometry args={[0.034, 0.04, 0.05, 6]} />
        <meshStandardMaterial color={palette.hoof} roughness={0.6} />
      </mesh>
    </group>
  );
}

function Horn({ side, palette }: { side: 1 | -1; palette: IMountainGoatPalette }): ReactElement {
  return (
    <group position={[side * 0.045, 0.08, 0]} rotation={[0, 0, -side * 0.15]}>
      {HORN_SEGMENTS.map(({ segment, radius }, index) => (
        <mesh key={index} position={[...segment.position]} rotation={[segment.rotationX, 0, 0]}>
          <cylinderGeometry args={[radius * 0.8, radius, segment.length + 0.01, 6]} />
          <meshStandardMaterial color={palette.horn} roughness={0.5} />
        </mesh>
      ))}
    </group>
  );
}

/** The head with its beard and horns: turns to look about, the beard wagging as it chews. */
function GoatHead({
  headRef,
  beardRef,
  palette,
}: {
  headRef: RefObject<Group | null>;
  beardRef: RefObject<Group | null>;
  palette: IMountainGoatPalette;
}): ReactElement {
  return (
    <group position={[0, 0.88, 0.33]}>
      <mesh position={[0, 0.12, 0.05]} rotation={[0.5, 0, 0]}>
        <cylinderGeometry args={[0.09, 0.115, 0.3, 8]} />
        <meshStandardMaterial color={palette.coat} roughness={0.9} />
      </mesh>
      <group ref={headRef} position={[0, 0.28, 0.12]}>
        <mesh position={[0, 0, 0.06]} scale={[0.85, 0.9, 1.4]}>
          <sphereGeometry args={[0.11, 12, 10]} />
          <meshStandardMaterial color={palette.coat} roughness={0.9} />
        </mesh>
        <mesh position={[0, -0.025, 0.2]} scale={[0.9, 0.85, 1]}>
          <sphereGeometry args={[0.055, 8, 6]} />
          <meshStandardMaterial color={palette.coat} roughness={0.9} />
        </mesh>
        <mesh position={[0, -0.015, 0.25]}>
          <sphereGeometry args={[0.02, 6, 6]} />
          <meshStandardMaterial color={palette.nose} roughness={0.5} />
        </mesh>
        {[-1, 1].map((side) => (
          <mesh key={side} position={[side * 0.07, 0.03, 0.12]}>
            <sphereGeometry args={[0.016, 6, 6]} />
            <meshStandardMaterial color={palette.eye} roughness={0.3} />
          </mesh>
        ))}
        {[-1, 1].map((side) => (
          <mesh key={side} position={[side * 0.1, 0.04, -0.01]} rotation={[0, 0, side * -0.5]} scale={[1.7, 0.45, 0.8]}>
            <sphereGeometry args={[0.04, 8, 6]} />
            <meshStandardMaterial color={palette.coat} roughness={0.9} />
          </mesh>
        ))}
        <Horn side={-1} palette={palette} />
        <Horn side={1} palette={palette} />
        {/* The beard, hanging from the chin */}
        <group ref={beardRef} position={[0, -0.07, 0.15]}>
          <mesh position={[0, -0.07, 0]} rotation={[Math.PI, 0, 0]}>
            <coneGeometry args={[0.045, 0.15, 6]} />
            <meshStandardMaterial color={palette.shag} roughness={1} />
          </mesh>
        </group>
      </group>
    </group>
  );
}

/**
 * A mountain goat: a stocky, shaggy body on sturdy legs with long-haired
 * "pantaloons", a bearded head and black horns sweeping back, in the coat
 * of its variant (white, grey, brown or black; `MOUNTAIN_GOAT_PALETTES`).
 * It bounds with its speed — the front legs together, then the hind, the
 * body rocking and springing — and, standing still, chews and turns its
 * head to look about it. Sits on the ground with its origin between its
 * hooves, facing +z (the server's mob position convention).
 */
export default function MountainGoatModel({
  bodyMaterialRef,
  movementRef,
  variant_id,
}: MobModelProps): ReactElement {
  const palette: IMountainGoatPalette = getMountainGoatPalette(variant_id);
  const legRefs = [
    useRef<Group | null>(null),
    useRef<Group | null>(null),
    useRef<Group | null>(null),
    useRef<Group | null>(null),
  ];
  const bodyRef = useRef<Group | null>(null);
  const headRef = useRef<Group | null>(null);
  const beardRef = useRef<Group | null>(null);
  const gaitPhaseRef = useRef<number>(0);
  // Desynchronize looking about between goats
  const lookOffsetRef = useRef<number>(Math.random() * Math.PI * 2);

  useFrame((state, delta) => {
    const speed: number = horizontalSpeed(movementRef?.current?.velocity);
    gaitPhaseRef.current = advanceGaitPhase(gaitPhaseRef.current, speed, delta, STRIDE_LENGTH);
    const amplitude: number = gaitAmplitude(speed, FULL_STRIDE_SPEED);
    const phase: number = gaitPhaseRef.current;
    LEGS.forEach((leg, index) => {
      const legGroup = legRefs[index]?.current;
      if (legGroup) {
        legGroup.rotation.x = Math.sin(phase + leg.phaseOffset) * LEG_SWING * amplitude;
      }
    });
    const body = bodyRef.current;
    if (body) {
      body.rotation.x = -Math.cos(phase) * BOUND_ROCK * amplitude;
      body.position.y = Math.abs(Math.sin(phase)) * BOUND_SPRING * amplitude;
    }
    // Standing still in the game (the wiki preview stands still and
    // looks ahead), it chews and looks about it
    const idle: boolean = !!movementRef && amplitude === 0;
    const time: number = state.clock.elapsedTime + lookOffsetRef.current;
    const head = headRef.current;
    if (head) {
      const look: number = idle ? Math.sin(time * 0.45) * LOOK_YAW : 0;
      head.rotation.y = easeToward(head.rotation.y, look, delta, 0.4);
    }
    const beard = beardRef.current;
    if (beard) {
      beard.rotation.x = idle ? Math.sin(time * 9) * 0.18 : 0;
    }
  });

  return (
    <group ref={bodyRef}>
      {LEGS.map((leg, index) => (
        <GoatLeg key={index} x={leg.x} z={leg.z} legRef={legRefs[index]!} palette={palette} />
      ))}
      {/* A stocky body, the long hair hanging beneath it, a hump at the shoulders */}
      <mesh position={[0, 0.74, 0]} scale={[0.85, 0.9, 1.35]}>
        <sphereGeometry args={[0.3, 16, 12]} />
        <meshStandardMaterial ref={bodyMaterialRef} color={palette.coat} roughness={0.9} />
      </mesh>
      <mesh position={[0, 0.66, 0.04]} scale={[0.82, 0.72, 1.2]}>
        <sphereGeometry args={[0.3, 12, 10]} />
        <meshStandardMaterial color={palette.shag} roughness={1} />
      </mesh>
      <mesh position={[0, 0.92, 0.2]} scale={[1, 0.8, 1.2]}>
        <sphereGeometry args={[0.2, 12, 10]} />
        <meshStandardMaterial color={palette.coat} roughness={0.9} />
      </mesh>
      {/* A short tuft of a tail */}
      <mesh position={[0, 0.84, -0.42]} scale={[0.8, 1.1, 0.8]}>
        <sphereGeometry args={[0.06, 8, 6]} />
        <meshStandardMaterial color={palette.shag} roughness={1} />
      </mesh>
      <GoatHead headRef={headRef} beardRef={beardRef} palette={palette} />
    </group>
  );
}
