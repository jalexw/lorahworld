"use client";

import type { ReactElement } from "react";
import { extend } from "@react-three/fiber";
import {
  CylinderGeometry,
  Mesh,
  MeshStandardMaterial,
  SphereGeometry,
} from "three";
import PooledPointLight from "@/game/world/lights/PooledPointLight";

extend({
  CylinderGeometry,
  SphereGeometry,
  Mesh,
  MeshStandardMaterial,
});

// Palette mirrors the hotbar pixel art icon (public/items/fire_staff.png)
const STAFF_WOOD_COLOR = "#5b3a1e";
const STAFF_WOOD_SHADE_COLOR = "#432a14";
const EMBER_COLOR = "#ff7a1a";
const EMBER_CORE_COLOR = "#ffd23f";

const SHAFT_LENGTH = 1.1;
/** How much of the shaft hangs below the grip point (the origin). */
const SHAFT_BELOW_GRIP = 0.38;

/**
 * 3D model for the `fire_staff` item: a gnarled wooden staff crowned with a
 * glowing ember that fireballs are cast from.
 *
 * Follows the held-item convention (see {@link HeldItemModel}): the grip
 * point sits at the origin and the staff extends along the +Y axis.
 */
export default function FireStaffModel(): ReactElement {
  const shaftCenterY: number = SHAFT_LENGTH / 2 - SHAFT_BELOW_GRIP;
  const shaftTopY: number = SHAFT_LENGTH - SHAFT_BELOW_GRIP;

  return (
    <group>
      {/* Main shaft, slightly tapered toward the top */}
      <mesh position={[0, shaftCenterY, 0]}>
        <cylinderGeometry args={[0.04, 0.055, SHAFT_LENGTH, 8]} />
        <meshStandardMaterial color={STAFF_WOOD_COLOR} roughness={0.9} />
      </mesh>

      {/* Butt of the staff */}
      <mesh position={[0, -SHAFT_BELOW_GRIP, 0]}>
        <sphereGeometry args={[0.055, 8, 8]} />
        <meshStandardMaterial color={STAFF_WOOD_SHADE_COLOR} roughness={0.9} />
      </mesh>

      {/* Gnarled prongs cradling the ember */}
      <mesh position={[0.05, shaftTopY + 0.03, 0]} rotation={[0, 0, -0.5]}>
        <cylinderGeometry args={[0.018, 0.028, 0.16, 6]} />
        <meshStandardMaterial color={STAFF_WOOD_SHADE_COLOR} roughness={0.9} />
      </mesh>
      <mesh position={[-0.05, shaftTopY + 0.03, 0]} rotation={[0, 0, 0.5]}>
        <cylinderGeometry args={[0.018, 0.028, 0.16, 6]} />
        <meshStandardMaterial color={STAFF_WOOD_SHADE_COLOR} roughness={0.9} />
      </mesh>

      {/* The ember: an emissive core wrapped in a translucent flame shell */}
      <mesh position={[0, shaftTopY + 0.12, 0]}>
        <sphereGeometry args={[0.07, 12, 12]} />
        <meshStandardMaterial
          color={EMBER_CORE_COLOR}
          emissive={EMBER_COLOR}
          emissiveIntensity={2}
          roughness={0.3}
        />
      </mesh>
      <mesh position={[0, shaftTopY + 0.12, 0]}>
        <sphereGeometry args={[0.1, 12, 12]} />
        <meshStandardMaterial
          color={EMBER_COLOR}
          transparent
          opacity={0.35}
          emissive={EMBER_COLOR}
          emissiveIntensity={1}
          roughness={0.4}
        />
      </mesh>

      {/* A soft glow thrown onto the character and nearby ground */}
      <PooledPointLight
        position={[0, shaftTopY + 0.12, 0]}
        color={EMBER_COLOR}
        intensity={0.8}
        distance={2.5}
        decay={2}
      />
    </group>
  );
}
