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

// Palette mirrors the hotbar pixel art icon (public/items/healing_staff.png):
// the same wood as the other staves, crowned with a warm green glow of life
const STAFF_WOOD_COLOR = "#5b3a1e";
const STAFF_WOOD_SHADE_COLOR = "#432a14";
const LIFE_COLOR = "#5ee878";
const LIFE_CORE_COLOR = "#d8ffe0";
const LEAF_COLOR = "#1f9d45";

const SHAFT_LENGTH = 1.1;
/** How much of the shaft hangs below the grip point (the origin). */
const SHAFT_BELOW_GRIP = 0.38;

/**
 * 3D model for the `healing_staff` item: a living willow staff, a few leaves
 * still sprouting from it, cupping a soft green glow that healing orbs drift
 * out of and mends are drawn from. A ring of motes slowly orbits the glow.
 *
 * Follows the held-item convention (see {@link HeldItemModel}): the grip
 * point sits at the origin and the staff extends along the +Y axis.
 */
export default function HealingStaffModel(): ReactElement {
  const shaftCenterY: number = SHAFT_LENGTH / 2 - SHAFT_BELOW_GRIP;
  const shaftTopY: number = SHAFT_LENGTH - SHAFT_BELOW_GRIP;
  const glowY: number = shaftTopY + 0.12;
  const motesRef = useRef<Group | null>(null);
  const glowRef = useRef<Group | null>(null);

  useFrame((state) => {
    const t: number = state.clock.elapsedTime;
    const motes = motesRef.current;
    if (motes) {
      // The motes drift lazily around the glow, tilting as they go
      motes.rotation.y = t * 0.9;
      motes.rotation.z = Math.sin(t * 0.7) * 0.3;
    }
    const glow = glowRef.current;
    if (glow) {
      // A slow breathing pulse, the way a heartbeat would read
      glow.scale.setScalar(1 + Math.sin(t * 2.4) * 0.08);
    }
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

      {/* Living sprigs cupping the glow */}
      <mesh position={[0.05, shaftTopY + 0.03, 0]} rotation={[0, 0, -0.5]}>
        <cylinderGeometry args={[0.018, 0.028, 0.16, 6]} />
        <meshStandardMaterial color={STAFF_WOOD_SHADE_COLOR} roughness={0.9} />
      </mesh>
      <mesh position={[-0.05, shaftTopY + 0.03, 0]} rotation={[0, 0, 0.5]}>
        <cylinderGeometry args={[0.018, 0.028, 0.16, 6]} />
        <meshStandardMaterial color={STAFF_WOOD_SHADE_COLOR} roughness={0.9} />
      </mesh>

      {/* A few leaves still growing from the willow */}
      <mesh position={[0.06, shaftTopY - 0.18, 0.02]} rotation={[0.3, 0, -1.1]}>
        <sphereGeometry args={[0.035, 8, 6]} />
        <meshStandardMaterial color={LEAF_COLOR} roughness={0.8} />
      </mesh>
      <mesh position={[-0.055, shaftTopY - 0.3, -0.02]} rotation={[-0.2, 0, 1.0]}>
        <sphereGeometry args={[0.03, 8, 6]} />
        <meshStandardMaterial color={LEAF_COLOR} roughness={0.8} />
      </mesh>
      <mesh position={[0.02, shaftTopY - 0.42, 0.05]} rotation={[1.2, 0, 0]}>
        <sphereGeometry args={[0.028, 8, 6]} />
        <meshStandardMaterial color={LEAF_COLOR} roughness={0.8} />
      </mesh>

      {/* The glow of life: a pale core inside a soft green shell */}
      <group ref={glowRef} position={[0, glowY, 0]}>
        <mesh>
          <sphereGeometry args={[0.06, 12, 12]} />
          <meshStandardMaterial
            color={LIFE_CORE_COLOR}
            emissive={LIFE_COLOR}
            emissiveIntensity={1.4}
            roughness={0.3}
          />
        </mesh>
        <mesh>
          <sphereGeometry args={[0.1, 14, 14]} />
          <meshStandardMaterial
            color={LIFE_COLOR}
            transparent
            opacity={0.4}
            emissive={LIFE_COLOR}
            emissiveIntensity={0.7}
            roughness={0.4}
          />
        </mesh>
      </group>

      {/* Motes of life drifting around the glow */}
      <group ref={motesRef} position={[0, glowY, 0]}>
        <mesh rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[0.14, 0.008, 6, 24]} />
          <meshStandardMaterial
            color={LIFE_CORE_COLOR}
            transparent
            opacity={0.5}
            emissive={LIFE_COLOR}
            emissiveIntensity={0.8}
          />
        </mesh>
        {[0, 1, 2].map((index) => (
          <mesh
            key={index}
            position={[
              Math.cos((index / 3) * Math.PI * 2) * 0.14,
              0,
              Math.sin((index / 3) * Math.PI * 2) * 0.14,
            ]}
          >
            <sphereGeometry args={[0.016, 6, 6]} />
            <meshStandardMaterial
              color={LIFE_CORE_COLOR}
              emissive={LIFE_CORE_COLOR}
              emissiveIntensity={1.2}
            />
          </mesh>
        ))}
      </group>

      {/* A warm green glow thrown onto the character and nearby ground */}
      <PooledPointLight
        position={[0, glowY, 0]}
        color={LIFE_COLOR}
        intensity={0.7}
        distance={2.5}
        decay={2}
      />
    </group>
  );
}
