"use client";

import { useRef, type ReactElement, type RefObject } from "react";
import { extend, useFrame } from "@react-three/fiber";
import { ConeGeometry, Mesh, MeshStandardMaterial, SphereGeometry, type Group } from "three";
import type { MobModelProps } from "./MobModelProps";
import {
  advanceGaitPhase,
  easeToward,
  gaitAmplitude,
  horizontalSpeed,
} from "./animal-gait";
import { getPenguinPalette, type IPenguinPalette } from "./animal-palettes";
import { penguinFootLift, penguinWaddleRoll } from "./penguin-waddle";

extend({ Mesh, MeshStandardMaterial, SphereGeometry, ConeGeometry });

/** World units travelled per full cycle of the waddle (a step with each foot). */
const STRIDE_LENGTH = 0.45;
/** Speed at which it waddles with its whole body. */
const FULL_WADDLE_SPEED = 2.5;
/** How far it leans into a run (radians). */
const RUN_LEAN = 0.25;
/** The flippers: held a little out at rest, out for balance on the run, raised in a flap. */
const FLIPPER_REST = 0.15;
const FLIPPER_RUN = 0.7;
const FLIPPER_FLAP = 1.1;

/** Height above its base to float a penguin's health bar: clear of its head. */
export const PENGUIN_HEALTH_BAR_HEIGHT = 1.2 as const satisfies number;

function Flipper({
  side,
  flipperRef,
  palette,
}: {
  side: 1 | -1;
  flipperRef: RefObject<Group | null>;
  palette: IPenguinPalette;
}): ReactElement {
  return (
    <group ref={flipperRef} position={[side * 0.2, 0.56, -0.01]} rotation={[0, 0, side * FLIPPER_REST]}>
      <mesh position={[0, -0.14, 0]} scale={[0.22, 1, 0.55]}>
        <sphereGeometry args={[0.15, 8, 8]} />
        <meshStandardMaterial color={palette.back} roughness={0.6} />
      </mesh>
    </group>
  );
}

/** The head: cocks to one side now and then. */
function PenguinHead({
  headRef,
  palette,
}: {
  headRef: RefObject<Group | null>;
  palette: IPenguinPalette;
}): ReactElement {
  return (
    <group ref={headRef} position={[0, 0.74, 0.02]}>
      <mesh position={[0, 0.05, 0]}>
        <sphereGeometry args={[0.15, 18, 14]} />
        <meshStandardMaterial color={palette.back} roughness={0.6} />
      </mesh>
      {/* An emperor's golden cheeks, a gentoo's white brows */}
      {[-1, 1].map((side) => (
        <mesh key={side} position={[side * 0.13, 0.06, 0.03]} rotation={[0.3, 0, 0]} scale={[0.45, 0.75, 0.85]}>
          <sphereGeometry args={[0.08, 10, 8]} />
          <meshStandardMaterial color={palette.patch} roughness={0.6} />
        </mesh>
      ))}
      {[-1, 1].map((side) => (
        <mesh key={side} position={[side * 0.07, 0.08, 0.12]}>
          <sphereGeometry args={[0.018, 6, 6]} />
          <meshStandardMaterial color={palette.eye} roughness={0.3} />
        </mesh>
      ))}
      {/* The bill, striped along its lower edge */}
      <mesh position={[0, 0.03, 0.19]} rotation={[Math.PI / 2, 0, 0]}>
        <coneGeometry args={[0.035, 0.12, 8]} />
        <meshStandardMaterial color={palette.beak} roughness={0.5} />
      </mesh>
      <mesh position={[0, 0.012, 0.17]} scale={[0.7, 0.35, 1.6]}>
        <sphereGeometry args={[0.03, 6, 6]} />
        <meshStandardMaterial color={palette.beakStripe} roughness={0.5} />
      </mesh>
    </group>
  );
}

/**
 * A penguin: an upright, egg-shaped body, dark of back and white of belly,
 * flippers at its sides, a round head with a bill and the markings of its
 * kind (an emperor's golden cheeks, a gentoo's white brows and orange
 * bill and feet; `PENGUIN_PALETTES`). It waddles with its speed — rolling
 * from foot to foot, leaning in and holding its flippers out the faster it
 * goes — and, standing still, flaps its flippers and cocks its head. Sits
 * on the ground with its origin between its feet, facing +z (the server's
 * mob position convention).
 */
export default function PenguinModel({
  bodyMaterialRef,
  movementRef,
  variant_id,
}: MobModelProps): ReactElement {
  const palette: IPenguinPalette = getPenguinPalette(variant_id);
  const bodyRef = useRef<Group | null>(null);
  const headRef = useRef<Group | null>(null);
  const flipperRefs = [useRef<Group | null>(null), useRef<Group | null>(null)];
  const footRefs = [useRef<Group | null>(null), useRef<Group | null>(null)];
  const gaitPhaseRef = useRef<number>(0);
  // Desynchronize flapping across the colony
  const flapOffsetRef = useRef<number>(Math.random() * Math.PI * 2);

  useFrame((state, delta) => {
    const speed: number = horizontalSpeed(movementRef?.current?.velocity);
    gaitPhaseRef.current = advanceGaitPhase(gaitPhaseRef.current, speed, delta, STRIDE_LENGTH);
    const amplitude: number = gaitAmplitude(speed, FULL_WADDLE_SPEED);
    const phase: number = gaitPhaseRef.current;
    const body = bodyRef.current;
    if (body) {
      body.rotation.z = penguinWaddleRoll(phase, amplitude);
      body.rotation.x = easeToward(body.rotation.x, RUN_LEAN * amplitude, delta, 0.2);
    }
    footRefs.forEach((footRef, index) => {
      const foot = footRef.current;
      if (foot) {
        foot.position.y = penguinFootLift(phase, index === 0 ? -1 : 1, amplitude);
      }
    });
    // Standing still in the game (the wiki preview stands still), it flaps
    // its flippers in bursts and cocks its head now and then
    const idle: boolean = !!movementRef && amplitude === 0;
    const time: number = state.clock.elapsedTime + flapOffsetRef.current;
    const flapping: boolean = idle && Math.sin(time * 0.7) > 0.75;
    const flipperTarget: number = flapping
      ? FLIPPER_REST + (Math.sin(time * 18) * 0.5 + 0.5) * FLIPPER_FLAP
      : FLIPPER_REST + (FLIPPER_RUN - FLIPPER_REST) * amplitude;
    flipperRefs.forEach((flipperRef, index) => {
      const flipper = flipperRef.current;
      if (flipper) {
        const side: number = index === 0 ? -1 : 1;
        flipper.rotation.z = easeToward(flipper.rotation.z, side * flipperTarget, delta, 0.05);
      }
    });
    const head = headRef.current;
    if (head) {
      const cock: number = idle && Math.sin(time * 0.35) > 0.6 ? 0.35 : 0;
      head.rotation.z = easeToward(head.rotation.z, cock, delta, 0.15);
    }
  });

  return (
    <group>
      {/* Feet, stepping in turn */}
      {[-1, 1].map((side, index) => (
        <group key={side} ref={footRefs[index]} position={[side * 0.08, 0, 0.05]}>
          <mesh position={[0, 0.02, 0.03]} scale={[1, 0.35, 1.5]}>
            <sphereGeometry args={[0.06, 8, 6]} />
            <meshStandardMaterial color={palette.feet} roughness={0.6} />
          </mesh>
        </group>
      ))}
      <group ref={bodyRef}>
        {/* The egg of a body, the white belly and its blushing bib out front */}
        <mesh position={[0, 0.38, 0]} scale={[0.85, 1.25, 0.8]}>
          <sphereGeometry args={[0.25, 24, 18]} />
          <meshStandardMaterial ref={bodyMaterialRef} color={palette.back} roughness={0.6} />
        </mesh>
        <mesh position={[0, 0.35, 0.07]} scale={[0.75, 1.1, 0.7]}>
          <sphereGeometry args={[0.24, 24, 18]} />
          <meshStandardMaterial color={palette.belly} roughness={0.7} />
        </mesh>
        <mesh position={[0, 0.56, 0.1]} scale={[1, 0.6, 0.62]}>
          <sphereGeometry args={[0.13, 20, 14]} />
          <meshStandardMaterial color={palette.bib} roughness={0.7} />
        </mesh>
        {/* A stub of a tail */}
        <mesh position={[0, 0.1, -0.18]} rotation={[-2.2, 0, 0]}>
          <coneGeometry args={[0.06, 0.12, 6]} />
          <meshStandardMaterial color={palette.back} roughness={0.6} />
        </mesh>
        <Flipper side={-1} flipperRef={flipperRefs[0]!} palette={palette} />
        <Flipper side={1} flipperRef={flipperRefs[1]!} palette={palette} />
        <PenguinHead headRef={headRef} palette={palette} />
      </group>
    </group>
  );
}
