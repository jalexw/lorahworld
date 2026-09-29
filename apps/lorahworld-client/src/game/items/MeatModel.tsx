"use client";

import type { ReactElement } from "react";
import { extend } from "@react-three/fiber";
import {
  CylinderGeometry,
  Mesh,
  MeshStandardMaterial,
  SphereGeometry,
} from "three";

extend({ CylinderGeometry, SphereGeometry, Mesh, MeshStandardMaterial });

// The hotbar icon's palette (game/world/textures/food-sprites.ts)
const MEAT_COLOR = "#a84834";
const MEAT_BROWNED_COLOR = "#76302a";
const BONE_COLOR = "#eee4cc";

/** Length of the bone from the knuckle (in the fist) to the meat. */
const BONE_LENGTH = 0.14;
const BONE_RADIUS = 0.018;
const KNUCKLE_RADIUS = 0.028;

/**
 * 3D model for the `meat` item: a drumstick — a plump, browned lump of
 * meat on the end of a bone, held by the bone like the hotbar icon draws
 * it. Follows the held-item convention (see {@link HeldItemModel}): grip at
 * the origin, the meat up the +Y axis.
 */
export default function MeatModel(): ReactElement {
  return (
    <group>
      {/* The bone's knuckle, poking out of the fist */}
      <mesh position={[-0.015, -0.02, 0]}>
        <sphereGeometry args={[KNUCKLE_RADIUS, 8, 6]} />
        <meshStandardMaterial color={BONE_COLOR} roughness={0.6} />
      </mesh>
      <mesh position={[0.015, -0.025, 0]}>
        <sphereGeometry args={[KNUCKLE_RADIUS, 8, 6]} />
        <meshStandardMaterial color={BONE_COLOR} roughness={0.6} />
      </mesh>
      {/* The bone */}
      <mesh position={[0, BONE_LENGTH / 2, 0]}>
        <cylinderGeometry args={[BONE_RADIUS, BONE_RADIUS, BONE_LENGTH, 8]} />
        <meshStandardMaterial color={BONE_COLOR} roughness={0.6} />
      </mesh>
      {/* The meat: a teardrop swelling away from the bone */}
      <mesh position={[0, BONE_LENGTH + 0.07, 0]} scale={[1, 1.35, 1]}>
        <sphereGeometry args={[0.075, 12, 10]} />
        <meshStandardMaterial color={MEAT_COLOR} roughness={0.7} />
      </mesh>
      {/* Where it narrows onto the bone, browned darker */}
      <mesh position={[0, BONE_LENGTH + 0.005, 0]} scale={[1, 0.8, 1]}>
        <sphereGeometry args={[0.045, 10, 8]} />
        <meshStandardMaterial color={MEAT_BROWNED_COLOR} roughness={0.75} />
      </mesh>
    </group>
  );
}
