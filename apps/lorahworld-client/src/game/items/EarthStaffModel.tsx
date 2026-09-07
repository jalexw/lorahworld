"use client";

import { useRef, type ReactElement } from "react";
import { extend, useFrame } from "@react-three/fiber";
import {
  CylinderGeometry,
  DodecahedronGeometry,
  Mesh,
  MeshStandardMaterial,
  SphereGeometry,
  type Group,
} from "three";

extend({
  CylinderGeometry,
  DodecahedronGeometry,
  SphereGeometry,
  Mesh,
  MeshStandardMaterial,
});

// Palette mirrors the hotbar pixel art icon (public/items/earth_staff.png):
// the same dark oak as the fire staff, clutching a chunk of raw bedrock
const STAFF_WOOD_COLOR = "#5b3a1e";
const STAFF_WOOD_SHADE_COLOR = "#432a14";
const ROCK_COLOR = "#8c7351";
const ROCK_HIGHLIGHT_COLOR = "#b39a70";

const SHAFT_LENGTH = 1.1;
/** How much of the shaft hangs below the grip point (the origin). */
const SHAFT_BELOW_GRIP = 0.38;

/** Where the pebbles that orbit the bedrock sit, relative to it. */
const ORBITING_PEBBLES: readonly {
  readonly radius: number;
  readonly phase: number;
  readonly height: number;
  readonly size: number;
}[] = [
  { radius: 0.15, phase: 0, height: 0.02, size: 0.02 },
  { radius: 0.17, phase: (Math.PI * 2) / 3, height: -0.03, size: 0.016 },
  { radius: 0.14, phase: (Math.PI * 4) / 3, height: 0.05, size: 0.018 },
];

/**
 * 3D model for the `earth_staff` item: a stout oaken staff whose roots
 * clutch a chunk of raw bedrock, with a few loose pebbles slowly drifting
 * around it, that rock blasts are hurled from.
 *
 * Follows the held-item convention (see {@link HeldItemModel}): the grip
 * point sits at the origin and the staff extends along the +Y axis.
 */
export default function EarthStaffModel(): ReactElement {
  const shaftCenterY: number = SHAFT_LENGTH / 2 - SHAFT_BELOW_GRIP;
  const shaftTopY: number = SHAFT_LENGTH - SHAFT_BELOW_GRIP;
  const rockY: number = shaftTopY + 0.12;
  const pebblesRef = useRef<Group | null>(null);

  useFrame((state) => {
    const pebbles = pebblesRef.current;
    if (!pebbles) return;
    // The pebbles drift ponderously around the bedrock
    pebbles.rotation.y = state.clock.elapsedTime * 0.8;
  });

  return (
    <group>
      {/* Main shaft, stouter than the other staves and tapered toward the top */}
      <mesh position={[0, shaftCenterY, 0]}>
        <cylinderGeometry args={[0.048, 0.062, SHAFT_LENGTH, 8]} />
        <meshStandardMaterial color={STAFF_WOOD_COLOR} roughness={0.95} />
      </mesh>

      {/* Butt of the staff */}
      <mesh position={[0, -SHAFT_BELOW_GRIP, 0]}>
        <sphereGeometry args={[0.062, 8, 8]} />
        <meshStandardMaterial color={STAFF_WOOD_SHADE_COLOR} roughness={0.9} />
      </mesh>

      {/* Roots clutching the bedrock, three of them to hold its weight */}
      {[0, (Math.PI * 2) / 3, (Math.PI * 4) / 3].map((angle) => (
        <mesh
          key={angle}
          position={[
            Math.cos(angle) * 0.055,
            shaftTopY + 0.04,
            Math.sin(angle) * 0.055,
          ]}
          rotation={[Math.sin(angle) * 0.55, 0, -Math.cos(angle) * 0.55]}
        >
          <cylinderGeometry args={[0.02, 0.032, 0.18, 6]} />
          <meshStandardMaterial color={STAFF_WOOD_SHADE_COLOR} roughness={0.95} />
        </mesh>
      ))}

      {/* The bedrock: a rough, matte lump with no glow of its own */}
      <mesh position={[0, rockY, 0]} rotation={[0.4, 0.3, 0.2]}>
        <dodecahedronGeometry args={[0.1, 0]} />
        <meshStandardMaterial
          color={ROCK_COLOR}
          roughness={1}
          metalness={0}
          flatShading
        />
      </mesh>

      {/* Loose pebbles drifting around the bedrock */}
      <group ref={pebblesRef} position={[0, rockY, 0]}>
        {ORBITING_PEBBLES.map((pebble) => (
          <mesh
            key={pebble.phase}
            position={[
              Math.cos(pebble.phase) * pebble.radius,
              pebble.height,
              Math.sin(pebble.phase) * pebble.radius,
            ]}
            rotation={[pebble.phase, pebble.phase * 0.5, 0]}
          >
            <dodecahedronGeometry args={[pebble.size, 0]} />
            <meshStandardMaterial
              color={ROCK_HIGHLIGHT_COLOR}
              roughness={1}
              flatShading
            />
          </mesh>
        ))}
      </group>
    </group>
  );
}
