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

// Palette mirrors the hotbar pixel art icon (public/items/wind_staff.png):
// pale ash wood, crowned with a whirl of near-white air
const STAFF_WOOD_COLOR = "#a08c66";
const STAFF_WOOD_SHADE_COLOR = "#6b5a3e";
const WIND_COLOR = "#b8f5e6";
const WIND_CORE_COLOR = "#f2fffb";

const SHAFT_LENGTH = 1.1;
/** How much of the shaft hangs below the grip point (the origin). */
const SHAFT_BELOW_GRIP = 0.38;

/**
 * 3D model for the `wind_staff` item: a slender staff of pale ash whose tip
 * is circled by a restless breeze — two rings of air whirling around a
 * faint, near-transparent core that wind gusts are loosed from.
 *
 * Follows the held-item convention (see {@link HeldItemModel}): the grip
 * point sits at the origin and the staff extends along the +Y axis.
 */
export default function WindStaffModel(): ReactElement {
  const shaftCenterY: number = SHAFT_LENGTH / 2 - SHAFT_BELOW_GRIP;
  const shaftTopY: number = SHAFT_LENGTH - SHAFT_BELOW_GRIP;
  const orbY: number = shaftTopY + 0.12;
  const innerRingRef = useRef<Group | null>(null);
  const outerRingRef = useRef<Group | null>(null);

  useFrame((state) => {
    const t: number = state.clock.elapsedTime;
    const inner = innerRingRef.current;
    if (inner) {
      // The rings whirl in opposite directions, each tipping as it goes
      inner.rotation.y = t * 4;
      inner.rotation.x = Math.sin(t * 1.7) * 0.5;
    }
    const outer = outerRingRef.current;
    if (outer) {
      outer.rotation.y = -t * 2.6;
      outer.rotation.z = Math.cos(t * 1.3) * 0.6;
    }
  });

  return (
    <group>
      {/* Main shaft, slightly tapered toward the top and thinner than the others */}
      <mesh position={[0, shaftCenterY, 0]}>
        <cylinderGeometry args={[0.032, 0.05, SHAFT_LENGTH, 8]} />
        <meshStandardMaterial color={STAFF_WOOD_COLOR} roughness={0.85} />
      </mesh>

      {/* Butt of the staff */}
      <mesh position={[0, -SHAFT_BELOW_GRIP, 0]}>
        <sphereGeometry args={[0.05, 8, 8]} />
        <meshStandardMaterial color={STAFF_WOOD_SHADE_COLOR} roughness={0.9} />
      </mesh>

      {/* Prongs cradling the whirl */}
      <mesh position={[0.05, shaftTopY + 0.03, 0]} rotation={[0, 0, -0.5]}>
        <cylinderGeometry args={[0.015, 0.025, 0.16, 6]} />
        <meshStandardMaterial color={STAFF_WOOD_SHADE_COLOR} roughness={0.9} />
      </mesh>
      <mesh position={[-0.05, shaftTopY + 0.03, 0]} rotation={[0, 0, 0.5]}>
        <cylinderGeometry args={[0.015, 0.025, 0.16, 6]} />
        <meshStandardMaterial color={STAFF_WOOD_SHADE_COLOR} roughness={0.9} />
      </mesh>

      {/* The eye of the breeze: a faint, barely-there core */}
      <mesh position={[0, orbY, 0]}>
        <sphereGeometry args={[0.05, 10, 10]} />
        <meshStandardMaterial
          color={WIND_CORE_COLOR}
          emissive={WIND_COLOR}
          emissiveIntensity={0.8}
          transparent
          opacity={0.5}
          roughness={0.3}
        />
      </mesh>

      {/* Two rings of air whirling around the core */}
      <group ref={innerRingRef} position={[0, orbY, 0]}>
        <mesh rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[0.09, 0.014, 6, 24]} />
          <meshStandardMaterial
            color={WIND_CORE_COLOR}
            transparent
            opacity={0.75}
            emissive={WIND_COLOR}
            emissiveIntensity={0.9}
          />
        </mesh>
      </group>
      <group ref={outerRingRef} position={[0, orbY, 0]}>
        <mesh rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[0.14, 0.01, 6, 28]} />
          <meshStandardMaterial
            color={WIND_COLOR}
            transparent
            opacity={0.55}
            emissive={WIND_COLOR}
            emissiveIntensity={0.6}
          />
        </mesh>
      </group>

      {/* A faint cool glow; air gives off far less light than an ember */}
      <PooledPointLight
        position={[0, orbY, 0]}
        color={WIND_COLOR}
        intensity={0.4}
        distance={2}
        decay={2}
      />
    </group>
  );
}
