"use client";

import { useRef, type ReactElement } from "react";
import { extend, useFrame } from "@react-three/fiber";
import {
  CylinderGeometry,
  Mesh,
  MeshStandardMaterial,
  SphereGeometry,
  TorusGeometry,
  type Group,
} from "three";
import PooledPointLight from "@/game/world/lights/PooledPointLight";

extend({
  CylinderGeometry,
  SphereGeometry,
  TorusGeometry,
  Mesh,
  MeshStandardMaterial,
});

// Palette mirrors the hotbar pixel art icon (public/items/water_staff.png):
// the same wood as the fire staff, crowned with water instead of an ember
const STAFF_WOOD_COLOR = "#5b3a1e";
const STAFF_WOOD_SHADE_COLOR = "#432a14";
const WATER_COLOR = "#1ac8ff";
const WATER_CORE_COLOR = "#c9f6ff";

const SHAFT_LENGTH = 1.1;
/** How much of the shaft hangs below the grip point (the origin). */
const SHAFT_BELOW_GRIP = 0.38;

/**
 * 3D model for the `water_staff` item: a driftwood staff cradling a sphere
 * of water that waterballs are flung from, with a ring of spray slowly
 * circling the orb.
 *
 * Follows the held-item convention (see {@link HeldItemModel}): the grip
 * point sits at the origin and the staff extends along the +Y axis.
 */
export default function WaterStaffModel(): ReactElement {
  const shaftCenterY: number = SHAFT_LENGTH / 2 - SHAFT_BELOW_GRIP;
  const shaftTopY: number = SHAFT_LENGTH - SHAFT_BELOW_GRIP;
  const orbY: number = shaftTopY + 0.12;
  const sprayRef = useRef<Group | null>(null);

  useFrame((state) => {
    const spray = sprayRef.current;
    if (!spray) return;
    // The spray ring wobbles around the orb like water sloshing
    spray.rotation.y = state.clock.elapsedTime * 1.5;
    spray.rotation.x = Math.sin(state.clock.elapsedTime * 2) * 0.35;
  });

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

      {/* Prongs cradling the orb */}
      <mesh position={[0.05, shaftTopY + 0.03, 0]} rotation={[0, 0, -0.5]}>
        <cylinderGeometry args={[0.018, 0.028, 0.16, 6]} />
        <meshStandardMaterial color={STAFF_WOOD_SHADE_COLOR} roughness={0.9} />
      </mesh>
      <mesh position={[-0.05, shaftTopY + 0.03, 0]} rotation={[0, 0, 0.5]}>
        <cylinderGeometry args={[0.018, 0.028, 0.16, 6]} />
        <meshStandardMaterial color={STAFF_WOOD_SHADE_COLOR} roughness={0.9} />
      </mesh>

      {/* The orb: a pale core inside a glassy shell of water */}
      <mesh position={[0, orbY, 0]}>
        <sphereGeometry args={[0.06, 12, 12]} />
        <meshStandardMaterial
          color={WATER_CORE_COLOR}
          emissive={WATER_COLOR}
          emissiveIntensity={1.2}
          roughness={0.2}
        />
      </mesh>
      <mesh position={[0, orbY, 0]}>
        <sphereGeometry args={[0.1, 14, 14]} />
        <meshStandardMaterial
          color={WATER_COLOR}
          transparent
          opacity={0.45}
          emissive={WATER_COLOR}
          emissiveIntensity={0.6}
          roughness={0.1}
          metalness={0.2}
        />
      </mesh>

      {/* A thin ring of spray circling the orb */}
      <group ref={sprayRef} position={[0, orbY, 0]}>
        <mesh rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[0.13, 0.012, 6, 24]} />
          <meshStandardMaterial
            color={WATER_CORE_COLOR}
            transparent
            opacity={0.7}
            emissive={WATER_COLOR}
            emissiveIntensity={0.8}
          />
        </mesh>
      </group>

      {/* A cool glow thrown onto the character and nearby ground */}
      <PooledPointLight
        position={[0, orbY, 0]}
        color={WATER_COLOR}
        intensity={0.7}
        distance={2.5}
        decay={2}
      />
    </group>
  );
}
