"use client";

import type { ReactElement } from "react";
import { extend } from "@react-three/fiber";
import {
  CylinderGeometry,
  Mesh,
  MeshStandardMaterial,
  SphereGeometry,
} from "three";

extend({
  CylinderGeometry,
  SphereGeometry,
  Mesh,
  MeshStandardMaterial,
});

// Palette mirrors the hotbar pixel art icon (public/items/tree_stick.png)
const STICK_COLOR = "#8a5a2b";
const STICK_SHADE_COLOR = "#6b4420";
const LEAF_COLOR = "#58a848";

const SHAFT_LENGTH = 0.9;
/** How much of the shaft hangs below the grip point (the origin). */
const SHAFT_BELOW_GRIP = 0.32;

/**
 * 3D model for the `tree_stick` item, shown while a character holds it.
 *
 * Follows the held-item convention (see {@link HeldItemModel}): the grip
 * point sits at the origin and the stick extends along the +Y axis.
 */
export default function TreeStickModel(): ReactElement {
  const shaftCenterY: number = SHAFT_LENGTH / 2 - SHAFT_BELOW_GRIP;
  const shaftTopY: number = SHAFT_LENGTH - SHAFT_BELOW_GRIP;

  return (
    <group>
      {/* Main shaft, slightly tapered toward the tip */}
      <mesh position={[0, shaftCenterY, 0]}>
        <cylinderGeometry args={[0.045, 0.065, SHAFT_LENGTH, 8]} />
        <meshStandardMaterial color={STICK_COLOR} roughness={0.9} />
      </mesh>

      {/* Rounded ends */}
      <mesh position={[0, shaftTopY, 0]}>
        <sphereGeometry args={[0.045, 8, 8]} />
        <meshStandardMaterial color={STICK_COLOR} roughness={0.9} />
      </mesh>
      <mesh position={[0, -SHAFT_BELOW_GRIP, 0]}>
        <sphereGeometry args={[0.065, 8, 8]} />
        <meshStandardMaterial color={STICK_SHADE_COLOR} roughness={0.9} />
      </mesh>

      {/* Short twig branching off near the tip */}
      <group position={[0, shaftTopY - 0.24, 0]} rotation={[0, 0, 0.7]}>
        <mesh position={[0, 0.1, 0]}>
          <cylinderGeometry args={[0.022, 0.032, 0.2, 6]} />
          <meshStandardMaterial color={STICK_SHADE_COLOR} roughness={0.9} />
        </mesh>

        {/* A stubborn little leaf still clinging to the twig */}
        <mesh position={[0, 0.24, 0]} scale={[0.6, 1, 1.4]}>
          <sphereGeometry args={[0.055, 8, 8]} />
          <meshStandardMaterial color={LEAF_COLOR} roughness={0.8} />
        </mesh>
      </group>
    </group>
  );
}
