"use client";

import type { ReactElement } from "react";
import { extend } from "@react-three/fiber";
import {
  BoxGeometry,
  CylinderGeometry,
  Mesh,
  MeshStandardMaterial,
  SphereGeometry,
} from "three";
import {
  TRAINING_DUMMY_HIT_RADIUS,
  TRAINING_DUMMY_HITBOX_CENTER_HEIGHT,
} from "@lorahworld/common/Combat";
import type { MobModelProps } from "./MobModelProps";

extend({ BoxGeometry, CylinderGeometry, Mesh, MeshStandardMaterial, SphereGeometry });

const BURLAP_COLOR = "#c9a66b";
const STAKE_COLOR = "#6e4b2a";
const ROPE_COLOR = "#8a6a3e";
const STRAW_COLOR = "#e6cb6a";
const TARGET_RED = "#b8322a";
const TARGET_WHITE = "#efe6d2";

/** Clear of the top of its sack head. */
export const TRAINING_DUMMY_HEALTH_BAR_HEIGHT = 2.0 as const satisfies number;

/** The sack body's radius and where it sits on the stake (drawn to the hitbox). */
const BODY_RADIUS = TRAINING_DUMMY_HIT_RADIUS * 0.72;
const BODY_CENTER_Y = TRAINING_DUMMY_HITBOX_CENTER_HEIGHT;
const BODY_HEIGHT = 0.8;
const HEAD_RADIUS = 0.22;
const HEAD_Y = BODY_CENTER_Y + BODY_HEIGHT / 2 + HEAD_RADIUS * 0.8;
const ARM_Y = BODY_CENTER_Y + 0.22;
const ARM_SPAN = 1.1;

/**
 * The tutorial's training dummy: a burlap sack stuffed with straw, lashed to
 * a wooden stake driven into the ground, a crossbar through its shoulders
 * with straw poking out of the sleeves, a sack head, and a red-and-white
 * target painted on its chest (the front, +z). It never moves; only the
 * sack (the body material) flashes when it is struck.
 */
export default function TrainingDummyModel({ bodyMaterialRef }: MobModelProps): ReactElement {
  return (
    <group>
      {/* The stake, from the ground up through the body */}
      <mesh position={[0, BODY_CENTER_Y / 2 + 0.1, 0]}>
        <cylinderGeometry args={[0.06, 0.07, BODY_CENTER_Y + 0.2, 8]} />
        <meshStandardMaterial color={STAKE_COLOR} roughness={0.9} />
      </mesh>
      {/* The crossbar the arms hang from */}
      <mesh position={[0, ARM_Y, 0]}>
        <boxGeometry args={[ARM_SPAN, 0.09, 0.09]} />
        <meshStandardMaterial color={STAKE_COLOR} roughness={0.9} />
      </mesh>
      {/* Straw sleeves at the crossbar's ends */}
      {[-1, 1].map((side) => (
        <mesh key={side} position={[side * (ARM_SPAN / 2), ARM_Y, 0]} rotation={[0, 0, (side * Math.PI) / 2]}>
          <cylinderGeometry args={[0.02, 0.09, 0.16, 6]} />
          <meshStandardMaterial color={STRAW_COLOR} roughness={1} />
        </mesh>
      ))}
      {/* The stuffed sack body: what flashes when it is hit */}
      <mesh position={[0, BODY_CENTER_Y, 0]}>
        <cylinderGeometry args={[BODY_RADIUS * 0.92, BODY_RADIUS, BODY_HEIGHT, 12]} />
        <meshStandardMaterial ref={bodyMaterialRef} color={BURLAP_COLOR} roughness={1} />
      </mesh>
      {/* Rope lashings at the waist and the neck */}
      {[BODY_CENTER_Y - BODY_HEIGHT * 0.3, BODY_CENTER_Y + BODY_HEIGHT / 2 - 0.03].map((y) => (
        <mesh key={y} position={[0, y, 0]}>
          <cylinderGeometry args={[BODY_RADIUS * 1.02, BODY_RADIUS * 1.02, 0.05, 12]} />
          <meshStandardMaterial color={ROPE_COLOR} roughness={1} />
        </mesh>
      ))}
      {/* The sack head, with a tuft of straw out of its top */}
      <mesh position={[0, HEAD_Y, 0]} scale={[1, 0.95, 1]}>
        <sphereGeometry args={[HEAD_RADIUS, 12, 10]} />
        <meshStandardMaterial color={BURLAP_COLOR} roughness={1} />
      </mesh>
      <mesh position={[0, HEAD_Y + HEAD_RADIUS * 0.95, 0]}>
        <cylinderGeometry args={[0.07, 0.02, 0.1, 6]} />
        <meshStandardMaterial color={STRAW_COLOR} roughness={1} />
      </mesh>
      {/* The target painted on its chest: red, white, red */}
      {[
        { radius: 0.17, color: TARGET_RED, depth: 0 },
        { radius: 0.11, color: TARGET_WHITE, depth: 0.004 },
        { radius: 0.05, color: TARGET_RED, depth: 0.008 },
      ].map(({ radius, color, depth }) => (
        <mesh
          key={radius}
          position={[0, BODY_CENTER_Y + 0.05, BODY_RADIUS * 0.97 + depth]}
          rotation={[Math.PI / 2, 0, 0]}
        >
          <cylinderGeometry args={[radius, radius, 0.01, 16]} />
          <meshStandardMaterial color={color} roughness={0.8} />
        </mesh>
      ))}
    </group>
  );
}
