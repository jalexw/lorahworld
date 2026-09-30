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
import { getTurkeyPalette, type ITurkeyPalette } from "./animal-palettes";
import { getTurkeyTailFanGeometry } from "./turkey-tail";

extend({ Mesh, MeshStandardMaterial, SphereGeometry, CylinderGeometry, ConeGeometry });

/** Hip height: the legs hang from here to the ground. */
const LEG_LENGTH = 0.28;
/** World units travelled per full cycle of the walk. */
const STRIDE_LENGTH = 0.55;
/** Speed at which the legs swing through their full arc. */
const FULL_STRIDE_SPEED = 3;
const LEG_SWING = 0.6;
/** How far the neck dips forward to peck at the leaf litter (radians). */
const PECK_PITCH = 1.25;
/** The fan folds narrow and tips back while the turkey is on the move. */
const TAIL_FOLDED_WIDTH = 0.3;
const TAIL_FOLDED_TILT = -0.9;
/** At rest the fan leans a little back from upright, displayed. */
const TAIL_DISPLAY_TILT = -0.25;

/** Where each leg hangs from, and the phase that puts them in step. */
const LEGS = [
  { x: -0.075, phaseOffset: 0 },
  { x: 0.075, phaseOffset: Math.PI },
] as const;

function TurkeyLeg({
  x,
  legRef,
  palette,
}: {
  x: number;
  legRef: RefObject<Group | null>;
  palette: ITurkeyPalette;
}): ReactElement {
  return (
    <group ref={legRef} position={[x, LEG_LENGTH, 0.02]}>
      <mesh position={[0, -LEG_LENGTH / 2, 0]}>
        <cylinderGeometry args={[0.018, 0.014, LEG_LENGTH, 5]} />
        <meshStandardMaterial color={palette.leg} roughness={0.7} />
      </mesh>
      {/* Splayed toes, flattened on the ground */}
      <mesh position={[0, -LEG_LENGTH + 0.01, 0.03]} scale={[1.4, 0.3, 1.8]}>
        <sphereGeometry args={[0.03, 6, 4]} />
        <meshStandardMaterial color={palette.leg} roughness={0.7} />
      </mesh>
    </group>
  );
}

/**
 * A wild turkey: a plump, dark body on two long legs, a bare blue-white
 * head with a red wattle and snood, and a barred tail fan, in the
 * plumage of its variant (bronze, slate or white; `TURKEY_PALETTES`). It
 * struts with its speed — legs alternating, head bobbing — folding its fan
 * as it goes, and, standing still, fans its tail out on display and pecks
 * at the leaf litter. Sits on the ground with its origin between its feet,
 * facing +z (the server's mob position convention).
 */
export default function TurkeyModel({
  bodyMaterialRef,
  movementRef,
  variant_id,
}: MobModelProps): ReactElement {
  const palette: ITurkeyPalette = getTurkeyPalette(variant_id);
  const legRefs = [useRef<Group | null>(null), useRef<Group | null>(null)];
  const neckRef = useRef<Group | null>(null);
  const tailRef = useRef<Group | null>(null);
  const gaitPhaseRef = useRef<number>(0);
  // Desynchronize pecking between turkeys
  const peckOffsetRef = useRef<number>(Math.random() * Math.PI * 2);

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
      // Pecking in quick bobs while it stands still (only in the game: the
      // wiki preview has no movement and stands tall); bobbing its head in
      // time with its steps as it walks
      const time: number = state.clock.elapsedTime + peckOffsetRef.current;
      const pecking: boolean = !!movementRef && amplitude === 0 && Math.sin(time * 0.6) > -0.2;
      const peck: number = pecking ? Math.max(0, Math.sin(time * 5)) ** 3 : 0;
      neck.rotation.x = easeToward(neck.rotation.x, peck * PECK_PITCH, delta, 0.06);
      neck.position.z = 0.16 + Math.sin(gaitPhaseRef.current * 2) * 0.03 * amplitude;
    }
    const tail = tailRef.current;
    if (tail) {
      const moving: boolean = amplitude > 0;
      tail.scale.x = easeToward(tail.scale.x, moving ? TAIL_FOLDED_WIDTH : 1, delta, 0.25);
      tail.rotation.x = easeToward(
        tail.rotation.x,
        moving ? TAIL_FOLDED_TILT : TAIL_DISPLAY_TILT,
        delta,
        0.25,
      );
    }
  });

  return (
    <group>
      {LEGS.map((leg, index) => (
        <TurkeyLeg key={index} x={leg.x} legRef={legRefs[index]!} palette={palette} />
      ))}

      {/* A plump body, the sheen of its breast out front, wings folded at its sides */}
      <mesh position={[0, 0.45, -0.02]} scale={[0.82, 0.78, 1.05]}>
        <sphereGeometry args={[0.24, 16, 12]} />
        <meshStandardMaterial ref={bodyMaterialRef} color={palette.body} roughness={0.75} />
      </mesh>
      <mesh position={[0, 0.43, 0.12]} scale={[0.95, 1, 0.9]}>
        <sphereGeometry args={[0.16, 12, 10]} />
        <meshStandardMaterial color={palette.breast} roughness={0.6} metalness={0.15} />
      </mesh>
      {[-1, 1].map((side) => (
        <mesh
          key={side}
          position={[side * 0.16, 0.45, -0.06]}
          rotation={[0.2, 0, side * 0.1]}
          scale={[0.28, 0.55, 0.95]}
        >
          <sphereGeometry args={[0.18, 10, 8]} />
          <meshStandardMaterial color={palette.wing} roughness={0.8} />
        </mesh>
      ))}

      {/* The tail fan, pivoting at the rump */}
      <group ref={tailRef} position={[0, 0.5, -0.2]} rotation={[TAIL_DISPLAY_TILT, 0, 0]}>
        <mesh geometry={getTurkeyTailFanGeometry(palette)}>
          <meshStandardMaterial vertexColors roughness={0.8} />
        </mesh>
      </group>

      {/* Neck and head, pivoting at the shoulders to peck */}
      <group ref={neckRef} position={[0, 0.54, 0.16]}>
        <mesh position={[0, 0.11, 0.03]} rotation={[0.25, 0, 0]}>
          <cylinderGeometry args={[0.035, 0.05, 0.24, 7]} />
          <meshStandardMaterial color={palette.neck} roughness={0.7} />
        </mesh>
        <mesh position={[0, 0.25, 0.07]} scale={[0.85, 0.95, 1.1]}>
          <sphereGeometry args={[0.058, 10, 8]} />
          <meshStandardMaterial color={palette.head} roughness={0.7} />
        </mesh>
        {/* Beak, the snood draped over it and the wattle at the throat */}
        <mesh position={[0, 0.245, 0.14]} rotation={[Math.PI / 2, 0, 0]}>
          <coneGeometry args={[0.018, 0.05, 6]} />
          <meshStandardMaterial color={palette.beak} roughness={0.5} />
        </mesh>
        <mesh position={[0.012, 0.23, 0.13]} scale={[0.6, 1.8, 0.6]}>
          <sphereGeometry args={[0.014, 6, 4]} />
          <meshStandardMaterial color={palette.wattle} roughness={0.6} />
        </mesh>
        <mesh position={[0, 0.19, 0.09]} scale={[0.8, 1.3, 0.8]}>
          <sphereGeometry args={[0.03, 8, 6]} />
          <meshStandardMaterial color={palette.wattle} roughness={0.6} />
        </mesh>
        {/* Eyes */}
        {[-1, 1].map((side) => (
          <mesh key={side} position={[side * 0.042, 0.265, 0.1]}>
            <sphereGeometry args={[0.011, 6, 6]} />
            <meshStandardMaterial color={palette.eye} roughness={0.3} />
          </mesh>
        ))}
      </group>
    </group>
  );
}
