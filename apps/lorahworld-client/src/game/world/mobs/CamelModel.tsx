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
import { advanceGaitPhase, gaitAmplitude, horizontalSpeed } from "./animal-gait";
import { getCamelPalette, type ICamelPalette } from "./animal-palettes";
import { CAMEL_BODY, layQuadrupedLegs } from "./quadruped-bodies";
import { sideViewSegmentBetween } from "./limb-segment";

extend({ Mesh, MeshStandardMaterial, SphereGeometry, CylinderGeometry });

/**
 * The legs swing from hips sunk into the body's underside (`CAMEL_BODY`),
 * bending at the knee at this height above the ground.
 */
const KNEE_HEIGHT = 0.52;
const UPPER_LEG = CAMEL_BODY.hipHeight - KNEE_HEIGHT;
/** World units travelled per full cycle of the pace. */
const STRIDE_LENGTH = 2.4;
/** Speed at which the legs swing through their full arc. */
const FULL_STRIDE_SPEED = 4.5;
/** How far a lifted foot folds back at the knee at a full stride (radians). */
const KNEE_BEND = 0.7;
/** How far the body sways from side to side with the pace (radians). */
const PACE_SWAY = 0.05;

/** Height above its base to float a camel's health bar: clear of its head and hump. */
export const CAMEL_HEALTH_BAR_HEIGHT = 2.35 as const satisfies number;

/** Where each leg hangs, and its phase in the pace (each side's legs in step). */
const LEGS = layQuadrupedLegs(CAMEL_BODY, "pace");

/** The neck dips forward from the shoulders, then rises to the head: joints in [y, z]. */
const NECK_BEND = [-0.12, 0.42] as const;
const NECK_TOP = [0.42, 0.62] as const;
const LOWER_NECK = sideViewSegmentBetween([0, 0], NECK_BEND);
const UPPER_NECK = sideViewSegmentBetween(NECK_BEND, NECK_TOP);

function CamelLeg({
  x,
  z,
  legRef,
  kneeRef,
  palette,
}: {
  x: number;
  z: number;
  legRef: RefObject<Group | null>;
  kneeRef: RefObject<Group | null>;
  palette: ICamelPalette;
}): ReactElement {
  const lower: number = KNEE_HEIGHT;
  return (
    <group ref={legRef} position={[x, CAMEL_BODY.hipHeight, z]}>
      {/* The haunch, swelling out of the body's underside into the leg */}
      <mesh position={[0, -0.16, 0]} scale={[1, 2.2, 1.2]}>
        <sphereGeometry args={[0.11, 10, 8]} />
        <meshStandardMaterial color={palette.coat} roughness={0.9} />
      </mesh>
      <mesh position={[0, -UPPER_LEG / 2, 0]}>
        <cylinderGeometry args={[CAMEL_BODY.legTopRadius, 0.06, UPPER_LEG, 7]} />
        <meshStandardMaterial color={palette.coat} roughness={0.9} />
      </mesh>
      <group ref={kneeRef} position={[0, -UPPER_LEG, 0]}>
        <mesh>
          <sphereGeometry args={[0.065, 8, 6]} />
          <meshStandardMaterial color={palette.coat} roughness={0.9} />
        </mesh>
        <mesh position={[0, -(lower - 0.05) / 2, 0]}>
          <cylinderGeometry args={[0.05, 0.045, lower - 0.05, 6]} />
          <meshStandardMaterial color={palette.coat} roughness={0.9} />
        </mesh>
        {/* The broad, padded foot */}
        <mesh position={[0, -lower + 0.035, 0.03]} scale={[1, 0.35, 1.3]}>
          <sphereGeometry args={[0.1, 8, 6]} />
          <meshStandardMaterial color={palette.pad} roughness={0.9} />
        </mesh>
      </group>
    </group>
  );
}

/** The long, crooked neck and the head, its lower jaw working as it chews. */
function CamelNeck({
  neckRef,
  jawRef,
  palette,
}: {
  neckRef: RefObject<Group | null>;
  jawRef: RefObject<Group | null>;
  palette: ICamelPalette;
}): ReactElement {
  return (
    <group ref={neckRef} position={[0, 1.4, 0.52]}>
      <mesh position={[...LOWER_NECK.position]} rotation={[LOWER_NECK.rotationX, 0, 0]}>
        <cylinderGeometry args={[0.11, 0.14, LOWER_NECK.length, 8]} />
        <meshStandardMaterial color={palette.coat} roughness={0.9} />
      </mesh>
      <mesh position={[0, NECK_BEND[0], NECK_BEND[1]]}>
        <sphereGeometry args={[0.11, 10, 8]} />
        <meshStandardMaterial color={palette.coat} roughness={0.9} />
      </mesh>
      <mesh position={[...UPPER_NECK.position]} rotation={[UPPER_NECK.rotationX, 0, 0]}>
        <cylinderGeometry args={[0.085, 0.11, UPPER_NECK.length, 8]} />
        <meshStandardMaterial color={palette.coat} roughness={0.9} />
      </mesh>
      <group position={[0, NECK_TOP[0] + 0.04, NECK_TOP[1] + 0.04]}>
        <mesh position={[0, 0, 0.07]} scale={[0.75, 0.75, 1.5]}>
          <sphereGeometry args={[0.135, 12, 10]} />
          <meshStandardMaterial color={palette.coat} roughness={0.9} />
        </mesh>
        <mesh position={[0, -0.02, 0.26]} scale={[0.8, 0.8, 1]}>
          <sphereGeometry args={[0.09, 10, 8]} />
          <meshStandardMaterial color={palette.muzzle} roughness={0.9} />
        </mesh>
        <group ref={jawRef} position={[0, -0.085, 0.22]}>
          <mesh scale={[0.75, 0.45, 1.1]}>
            <sphereGeometry args={[0.065, 8, 6]} />
            <meshStandardMaterial color={palette.muzzle} roughness={0.9} />
          </mesh>
        </group>
        {[-1, 1].map((side) => (
          <mesh key={side} position={[side * 0.09, 0.045, 0.11]}>
            <sphereGeometry args={[0.018, 6, 6]} />
            <meshStandardMaterial color={palette.eye} roughness={0.3} />
          </mesh>
        ))}
        {[-1, 1].map((side) => (
          <mesh key={side} position={[side * 0.08, 0.11, -0.03]} scale={[0.6, 1.2, 0.6]}>
            <sphereGeometry args={[0.035, 6, 6]} />
            <meshStandardMaterial color={palette.coat} roughness={0.9} />
          </mesh>
        ))}
      </group>
    </group>
  );
}

/**
 * A camel: a deep body high on long, knobbly legs with padded feet, a
 * single great hump crowned with shaggier hair, and a long neck that dips
 * forward before it rises to the head, in the coat of its variant (tan,
 * brown or white; `CAMEL_PALETTES`). It ambles in a pace with its speed —
 * the legs of each side swinging together, the lifted feet folding back at
 * the knee, the body swaying side to side — and, standing still, chews its
 * cud. Sits on the ground with its origin between its feet, facing +z (the
 * server's mob position convention).
 */
export default function CamelModel({
  bodyMaterialRef,
  movementRef,
  variant_id,
}: MobModelProps): ReactElement {
  const palette: ICamelPalette = getCamelPalette(variant_id);
  const legRefs = [
    useRef<Group | null>(null),
    useRef<Group | null>(null),
    useRef<Group | null>(null),
    useRef<Group | null>(null),
  ];
  const kneeRefs = [
    useRef<Group | null>(null),
    useRef<Group | null>(null),
    useRef<Group | null>(null),
    useRef<Group | null>(null),
  ];
  const bodyRef = useRef<Group | null>(null);
  const neckRef = useRef<Group | null>(null);
  const jawRef = useRef<Group | null>(null);
  const gaitPhaseRef = useRef<number>(0);
  // Desynchronize chewing between camels
  const chewOffsetRef = useRef<number>(Math.random() * Math.PI * 2);

  useFrame((state, delta) => {
    const speed: number = horizontalSpeed(movementRef?.current?.velocity);
    gaitPhaseRef.current = advanceGaitPhase(gaitPhaseRef.current, speed, delta, STRIDE_LENGTH);
    const amplitude: number = gaitAmplitude(speed, FULL_STRIDE_SPEED);
    const phase: number = gaitPhaseRef.current;
    LEGS.forEach((leg, index) => {
      const legPhase: number = phase + leg.phaseOffset;
      const legGroup = legRefs[index]?.current;
      if (legGroup) {
        legGroup.rotation.x = Math.sin(legPhase) * CAMEL_BODY.legSwing * amplitude;
      }
      // The foot folds back while the leg swings forward through the air
      const knee = kneeRefs[index]?.current;
      if (knee) {
        knee.rotation.x = Math.max(0, Math.cos(legPhase)) * KNEE_BEND * amplitude;
      }
    });
    const body = bodyRef.current;
    if (body) {
      body.rotation.z = Math.sin(phase) * PACE_SWAY * amplitude;
    }
    // Standing still in the game (the wiki preview stands still), it chews
    // its cud, swaying its neck a little
    const idle: boolean = !!movementRef && amplitude === 0;
    const time: number = state.clock.elapsedTime + chewOffsetRef.current;
    const jaw = jawRef.current;
    if (jaw) {
      jaw.rotation.y = idle ? Math.sin(time * 4) * 0.25 : 0;
      jaw.position.x = idle ? Math.sin(time * 4) * 0.012 : 0;
    }
    const neck = neckRef.current;
    if (neck) {
      neck.rotation.x = Math.sin(phase * 2) * 0.05 * amplitude + (idle ? Math.sin(time * 0.6) * 0.06 : 0);
    }
  });

  return (
    <group ref={bodyRef}>
      {LEGS.map((leg, index) => (
        <CamelLeg
          key={index}
          x={leg.x}
          z={leg.z}
          legRef={legRefs[index]!}
          kneeRef={kneeRefs[index]!}
          palette={palette}
        />
      ))}
      {/* A deep body, the great hump on its back crowned with shaggier hair */}
      <mesh position={[...CAMEL_BODY.torso.center]} scale={[...CAMEL_BODY.torso.semiAxes]}>
        <sphereGeometry args={[1, 16, 12]} />
        <meshStandardMaterial ref={bodyMaterialRef} color={palette.coat} roughness={0.9} />
      </mesh>
      <mesh position={[0, 1.68, -0.02]} scale={[0.8, 0.85, 1.1]}>
        <sphereGeometry args={[0.32, 14, 10]} />
        <meshStandardMaterial color={palette.coat} roughness={0.9} />
      </mesh>
      <mesh position={[0, 1.88, -0.02]} scale={[0.9, 0.45, 1.1]}>
        <sphereGeometry args={[0.16, 10, 8]} />
        <meshStandardMaterial color={palette.shag} roughness={1} />
      </mesh>
      {/* A thin tail with a tuft at its end */}
      <mesh position={[0, 1.2, -0.68]} rotation={[0.2, 0, 0]}>
        <cylinderGeometry args={[0.025, 0.02, 0.4, 5]} />
        <meshStandardMaterial color={palette.coat} roughness={0.9} />
      </mesh>
      <mesh position={[0, 1.0, -0.72]} scale={[0.7, 1.3, 0.7]}>
        <sphereGeometry args={[0.05, 6, 6]} />
        <meshStandardMaterial color={palette.shag} roughness={1} />
      </mesh>
      <CamelNeck neckRef={neckRef} jawRef={jawRef} palette={palette} />
    </group>
  );
}
