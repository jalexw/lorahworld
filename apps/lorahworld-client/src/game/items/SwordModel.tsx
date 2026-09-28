"use client";

import type { ReactElement } from "react";
import { extend } from "@react-three/fiber";
import {
  BoxGeometry,
  ConeGeometry,
  CylinderGeometry,
  Mesh,
  MeshStandardMaterial,
  SphereGeometry,
} from "three";

extend({
  BoxGeometry,
  ConeGeometry,
  CylinderGeometry,
  SphereGeometry,
  Mesh,
  MeshStandardMaterial,
});

// Palette mirrors the hotbar pixel art icon (public/items/iron_sword.png,
// `game/world/textures/weapon-sprites.ts`)
const BLADE_COLOR = "#969ca3";
const EDGE_COLOR = "#ced4da";
const FULLER_COLOR = "#60656c";
const BRASS_COLOR = "#b0893e";
const GRIP_COLOR = "#5a3a22";

/** How long the blade is, from the crossguard to the point. */
const BLADE_LENGTH = 0.72;
const BLADE_WIDTH = 0.075;
const BLADE_THICKNESS = 0.018;
/** The crossguard's height above the grip point (the origin). */
const GUARD_Y = 0.1;
const GRIP_LENGTH = 0.2;

/**
 * 3D model for the `iron_sword` item, shown while a character holds it: a
 * leather grip with a brass pommel below the hand, a brass crossguard just
 * above it, and a straight double-edged blade with a darker fuller running
 * up its flat to a point. The edges face forward and back (±Z), so a swing
 * leads with an edge.
 *
 * Follows the held-item convention (see {@link HeldItemModel}): the grip
 * point sits at the origin and the sword extends along the +Y axis.
 */
export default function SwordModel(): ReactElement {
  const bladeCenterY: number = GUARD_Y + BLADE_LENGTH / 2;
  const bladeTopY: number = GUARD_Y + BLADE_LENGTH;
  return (
    <group>
      {/* Grip, wrapped in leather, the hand closing round its middle */}
      <mesh position={[0, GUARD_Y - GRIP_LENGTH / 2, 0]}>
        <cylinderGeometry args={[0.026, 0.03, GRIP_LENGTH, 8]} />
        <meshStandardMaterial color={GRIP_COLOR} roughness={0.95} />
      </mesh>
      {/* Pommel */}
      <mesh position={[0, GUARD_Y - GRIP_LENGTH - 0.02, 0]}>
        <sphereGeometry args={[0.04, 10, 8]} />
        <meshStandardMaterial color={BRASS_COLOR} metalness={0.6} roughness={0.4} />
      </mesh>
      {/* Crossguard, across the edges */}
      <mesh position={[0, GUARD_Y, 0]}>
        <boxGeometry args={[0.045, 0.035, 0.24]} />
        <meshStandardMaterial color={BRASS_COLOR} metalness={0.6} roughness={0.4} />
      </mesh>
      {/* Blade: the flat, then a lighter edge down either side */}
      <mesh position={[0, bladeCenterY, 0]}>
        <boxGeometry args={[BLADE_THICKNESS, BLADE_LENGTH, BLADE_WIDTH]} />
        <meshStandardMaterial color={BLADE_COLOR} metalness={0.7} roughness={0.35} />
      </mesh>
      {[1, -1].map((side) => (
        <mesh key={side} position={[0, bladeCenterY, side * (BLADE_WIDTH / 2 + 0.006)]}>
          <boxGeometry args={[BLADE_THICKNESS * 0.6, BLADE_LENGTH, 0.012]} />
          <meshStandardMaterial color={EDGE_COLOR} metalness={0.8} roughness={0.25} />
        </mesh>
      ))}
      {/* The fuller, a darker groove up the flat */}
      <mesh position={[0, GUARD_Y + BLADE_LENGTH * 0.4, 0]}>
        <boxGeometry args={[BLADE_THICKNESS * 1.1, BLADE_LENGTH * 0.62, 0.016]} />
        <meshStandardMaterial color={FULLER_COLOR} metalness={0.6} roughness={0.45} />
      </mesh>
      {/* The point: a four-sided cone flattened to the blade's thickness */}
      <mesh position={[0, bladeTopY + 0.05, 0]} scale={[0.25, 1, 1]}>
        <coneGeometry args={[BLADE_WIDTH / 2 + 0.012, 0.1, 4]} />
        <meshStandardMaterial color={EDGE_COLOR} metalness={0.8} roughness={0.25} />
      </mesh>
    </group>
  );
}
