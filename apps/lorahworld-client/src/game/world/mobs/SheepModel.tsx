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
import { getSheepPalette, type ISheepPalette } from "./animal-palettes";
import { QUADRUPED_LEG_CORNERS, quadrupedLegPhaseOffset } from "./quadruped-gait";
import { getSheepFleeceGeometry } from "./sheep-fleece";

extend({ Mesh, MeshStandardMaterial, SphereGeometry, CylinderGeometry });

/** Hip height: the legs hang from here, their tops tucked into the fleece. */
const LEG_LENGTH = 0.38;
/** World units travelled per full cycle of the trot. */
const STRIDE_LENGTH = 0.9;
/** Speed at which the legs swing through their full arc. */
const FULL_STRIDE_SPEED = 3;
/** How far a leg swings forward and back at a full stride (radians). */
const LEG_SWING = 0.55;
/** How far the neck dips to crop the grass (radians). */
const GRAZE_PITCH = 1.1;

/** Height above its base to float a sheep's health bar: clear of the fleece. */
export const SHEEP_HEALTH_BAR_HEIGHT = 1.3 as const satisfies number;

/** Where each leg hangs, and its phase in the trot (diagonal pairs in step). */
const LEGS = QUADRUPED_LEG_CORNERS.map((corner) => ({
  x: corner.side * 0.14,
  z: corner.front ? 0.24 : -0.24,
  phaseOffset: quadrupedLegPhaseOffset("trot", corner),
}));

function SheepLeg({
  x,
  z,
  legRef,
  palette,
}: {
  x: number;
  z: number;
  legRef: RefObject<Group | null>;
  palette: ISheepPalette;
}): ReactElement {
  return (
    <group ref={legRef} position={[x, LEG_LENGTH, z]}>
      <mesh position={[0, -LEG_LENGTH / 2, 0]}>
        <cylinderGeometry args={[0.05, 0.035, LEG_LENGTH, 6]} />
        <meshStandardMaterial color={palette.face} roughness={0.85} />
      </mesh>
      <mesh position={[0, -LEG_LENGTH + 0.025, 0]}>
        <cylinderGeometry args={[0.036, 0.042, 0.05, 6]} />
        <meshStandardMaterial color={palette.hoof} roughness={0.6} />
      </mesh>
    </group>
  );
}

/** The dark face under a woolly topknot, pivoting at the shoulders to graze. */
function SheepHead({
  neckRef,
  palette,
}: {
  neckRef: RefObject<Group | null>;
  palette: ISheepPalette;
}): ReactElement {
  return (
    <group ref={neckRef} position={[0, 0.74, 0.36]}>
      <mesh position={[0, 0.04, 0.22]} scale={[0.78, 0.85, 1.2]}>
        <sphereGeometry args={[0.12, 12, 10]} />
        <meshStandardMaterial color={palette.face} roughness={0.85} />
      </mesh>
      {/* Woolly topknot */}
      <mesh position={[0, 0.13, 0.15]} scale={[1.1, 0.8, 1]}>
        <sphereGeometry args={[0.085, 10, 8]} />
        <meshStandardMaterial color={palette.wool} roughness={1} />
      </mesh>
      {/* Ears, sticking out sideways */}
      {[-1, 1].map((side) => (
        <mesh
          key={side}
          position={[side * 0.12, 0.07, 0.15]}
          rotation={[0, 0, side * -0.35]}
          scale={[1.8, 0.45, 0.9]}
        >
          <sphereGeometry args={[0.045, 8, 6]} />
          <meshStandardMaterial color={palette.face} roughness={0.85} />
        </mesh>
      ))}
      {/* Amber eyes and a dark nose */}
      {[-1, 1].map((side) => (
        <mesh key={side} position={[side * 0.075, 0.08, 0.27]}>
          <sphereGeometry args={[0.018, 6, 6]} />
          <meshStandardMaterial color={palette.eye} roughness={0.3} />
        </mesh>
      ))}
      <mesh position={[0, 0.01, 0.36]} scale={[1.3, 0.8, 0.8]}>
        <sphereGeometry args={[0.025, 6, 6]} />
        <meshStandardMaterial color={palette.hoof} roughness={0.5} />
      </mesh>
    </group>
  );
}

/**
 * A sheep: a round, woolly fleece on four short dark legs, a dark face
 * under a topknot of wool, in the fleece of its variant (white, grey,
 * brown or black; `SHEEP_PALETTES`). It trots with its speed (diagonal
 * legs in step) and, standing still, dips its head to crop the grass —
 * looking up now and then. Sits on the ground with its origin between its
 * hooves, facing +z (the server's mob position convention).
 */
export default function SheepModel({
  bodyMaterialRef,
  movementRef,
  variant_id,
}: MobModelProps): ReactElement {
  const palette: ISheepPalette = getSheepPalette(variant_id);
  const legRefs = [
    useRef<Group | null>(null),
    useRef<Group | null>(null),
    useRef<Group | null>(null),
    useRef<Group | null>(null),
  ];
  const neckRef = useRef<Group | null>(null);
  const gaitPhaseRef = useRef<number>(0);
  // Desynchronize grazing across the flock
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
      // has no movement and stands tall), lifting its head every so often
      const lookingUp: boolean =
        Math.sin(state.clock.elapsedTime * 0.4 + lookOffsetRef.current) > 0.7;
      const grazing: boolean = !!movementRef && amplitude === 0 && !lookingUp;
      const bob: number = Math.sin(gaitPhaseRef.current * 2) * 0.06 * amplitude;
      neck.rotation.x = easeToward(neck.rotation.x, grazing ? GRAZE_PITCH : bob, delta, 0.3);
    }
  });

  return (
    <group>
      {LEGS.map((leg, index) => (
        <SheepLeg key={index} x={leg.x} z={leg.z} legRef={legRefs[index]!} palette={palette} />
      ))}
      {/* The fleece: one geometry, so its material is the one that flashes */}
      <mesh geometry={getSheepFleeceGeometry(palette)}>
        <meshStandardMaterial ref={bodyMaterialRef} vertexColors roughness={1} />
      </mesh>
      <SheepHead neckRef={neckRef} palette={palette} />
    </group>
  );
}
