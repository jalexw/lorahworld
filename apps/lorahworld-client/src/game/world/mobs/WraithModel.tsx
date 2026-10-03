"use client";

import { useRef, type ReactElement } from "react";
import { extend, useFrame } from "@react-three/fiber";
import {
  ConeGeometry,
  DoubleSide,
  Mesh,
  MeshStandardMaterial,
  SphereGeometry,
  type Group,
} from "three";
import { WRAITH_CAST_HEIGHT } from "@lorahworld/common/Combat";
import type { MobModelProps } from "./MobModelProps";
import { easeToward, horizontalSpeed } from "./animal-gait";

extend({ Mesh, MeshStandardMaterial, SphereGeometry, ConeGeometry });

const ROBE_COLOR = "#3a4052";
const HOOD_SHADOW_COLOR = "#05060a";
const EYE_COLOR = "#a8f4ff";
const HAND_COLOR = "#b9b6aa";

/** How high the hem of its robe drifts above the ground, and how far it bobs. */
const HOVER_HEIGHT = 0.3;
const HOVER_BOB = 0.08;
/** How far it leans into its flight at full speed (radians). */
const FLIGHT_LEAN = 0.3;
const FULL_LEAN_SPEED = 4.5;

/** Height above its base to float a wraith's health bar: clear of the hood. */
export const WRAITH_HEALTH_BAR_HEIGHT = 2.3 as const satisfies number;

/** Rags hanging from the hem, round the bottom of the robe. */
const TATTERS: readonly number[] = [0, 1, 2, 3, 4, 5, 6].map((i) => (i / 7) * Math.PI * 2);

/**
 * A wraith: a tattered, hooded robe with nothing inside but shadow and a
 * pair of pale burning eyes, skeletal hands reaching from its sleeves. It
 * never touches the ground — drifting a little above it, bobbing — leans
 * into its flight with its speed, and its sleeves sway as if in a wind
 * nobody else feels. Its gusts leave from between its hands, at the
 * `WRAITH_CAST_HEIGHT` the server launches them from. Origin on the ground
 * beneath it, facing +z (the server's mob position convention).
 */
export default function WraithModel({ bodyMaterialRef, movementRef }: MobModelProps): ReactElement {
  const floatRef = useRef<Group | null>(null);
  const leftArmRef = useRef<Group | null>(null);
  const rightArmRef = useRef<Group | null>(null);
  const driftOffsetRef = useRef<number>(Math.random() * Math.PI * 2);

  useFrame((state, delta) => {
    const time: number = state.clock.elapsedTime + driftOffsetRef.current;
    const speed: number = horizontalSpeed(movementRef?.current?.velocity);
    const lean: number = Math.min(1, speed / FULL_LEAN_SPEED) * FLIGHT_LEAN;
    const body = floatRef.current;
    if (body) {
      body.position.y = HOVER_HEIGHT + Math.sin(time * 1.4) * HOVER_BOB;
      body.rotation.x = easeToward(body.rotation.x, lean, delta, 0.3);
      body.rotation.z = Math.sin(time * 0.7) * 0.05;
    }
    if (leftArmRef.current) leftArmRef.current.rotation.x = -1.1 + Math.sin(time * 1.9) * 0.15;
    if (rightArmRef.current) rightArmRef.current.rotation.x = -1.1 + Math.sin(time * 1.9 + 1.4) * 0.15;
  });

  return (
    <group ref={floatRef} position={[0, HOVER_HEIGHT, 0]}>
      {/* The robe, open at the bottom, and its ragged hem */}
      <mesh position={[0, 0.65, 0]}>
        <coneGeometry args={[0.48, 1.4, 9, 1, true]} />
        <meshStandardMaterial ref={bodyMaterialRef} color={ROBE_COLOR} roughness={1} side={DoubleSide} />
      </mesh>
      {TATTERS.map((angle) => (
        <mesh
          key={angle}
          position={[Math.sin(angle) * 0.4, -0.08, Math.cos(angle) * 0.4]}
          rotation={[Math.PI, 0, 0]}
        >
          <coneGeometry args={[0.08, 0.25, 4]} />
          <meshStandardMaterial color={ROBE_COLOR} roughness={1} />
        </mesh>
      ))}

      {/* Hunched shoulders and the hood */}
      <mesh position={[0, 1.15, -0.02]} scale={[1.15, 0.75, 0.9]}>
        <sphereGeometry args={[0.28, 12, 10]} />
        <meshStandardMaterial color={ROBE_COLOR} roughness={1} />
      </mesh>
      <mesh position={[0, 1.42, -0.02]} scale={[0.95, 1.1, 1.05]}>
        <sphereGeometry args={[0.22, 14, 12]} />
        <meshStandardMaterial color={ROBE_COLOR} roughness={1} />
      </mesh>
      <mesh position={[0, 1.6, -0.12]} rotation={[-0.5, 0, 0]}>
        <coneGeometry args={[0.1, 0.25, 8]} />
        <meshStandardMaterial color={ROBE_COLOR} roughness={1} />
      </mesh>
      {/* The shadow inside the hood, and its eyes */}
      <mesh position={[0, 1.4, 0.14]} scale={[0.8, 0.95, 0.6]}>
        <sphereGeometry args={[0.17, 12, 10]} />
        <meshStandardMaterial color={HOOD_SHADOW_COLOR} roughness={1} />
      </mesh>
      {[-1, 1].map((side) => (
        <mesh key={side} position={[side * 0.065, 1.43, 0.235]} scale={[1, 0.6, 0.6]}>
          <sphereGeometry args={[0.032, 8, 6]} />
          <meshStandardMaterial color={EYE_COLOR} emissive={EYE_COLOR} emissiveIntensity={1.8} />
        </mesh>
      ))}

      {/* Sleeves reaching forward, bony hands at their ends */}
      {([
        [-1, leftArmRef],
        [1, rightArmRef],
      ] as const).map(([side, armRef]) => (
        <group key={side} ref={armRef} position={[side * 0.27, 1.2, 0.02]} rotation={[-1.1, 0, side * 0.25]}>
          {/* Flaring toward the wrist */}
          <mesh position={[0, -0.25, 0]}>
            <coneGeometry args={[0.11, 0.5, 7, 1, true]} />
            <meshStandardMaterial color={ROBE_COLOR} roughness={1} side={DoubleSide} />
          </mesh>
          <mesh position={[0, -0.52, 0]} scale={[0.8, 1.3, 0.5]}>
            <sphereGeometry args={[0.05, 6, 5]} />
            <meshStandardMaterial color={HAND_COLOR} roughness={0.8} />
          </mesh>
        </group>
      ))}

      {/* A cold glimmer where its gusts gather, between its hands */}
      <mesh position={[0, WRAITH_CAST_HEIGHT - HOVER_HEIGHT, 0.5]}>
        <sphereGeometry args={[0.04, 6, 5]} />
        <meshStandardMaterial color={EYE_COLOR} emissive={EYE_COLOR} emissiveIntensity={1} transparent opacity={0.6} />
      </mesh>
    </group>
  );
}
