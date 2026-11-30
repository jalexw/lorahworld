"use client";

import type { ReactElement } from "react";
import { extend } from "@react-three/fiber";
import { BoxGeometry, CylinderGeometry, Mesh, MeshStandardMaterial, TorusGeometry } from "three";
import { SHEARS_MODEL_LOOK } from "./wool-palettes";

extend({ BoxGeometry, CylinderGeometry, Mesh, MeshStandardMaterial, TorusGeometry });

/** How far apart the two arms run, centre to centre. */
const ARM_SPACING = 0.036;
/** The bent-wood spring: its loop's radius below the grip, and the wood's thickness. */
const SPRING_RADIUS = ARM_SPACING / 2;
const WOOD_THICKNESS = 0.009;
/** The straight arms, from the loop up to the lashings. */
const ARM_LENGTH = 0.1;
/** Each knapped blade: its length, width and thickness, and how far it splays open. */
const BLADE_LENGTH = 0.15;
const BLADE_WIDTH = 0.02;
const BLADE_THICKNESS = 0.005;
const BLADE_SPLAY_RADIANS = 0.12;

/**
 * 3D model for the `shears` item: spring shears — a strip of bent wood
 * looped at the bottom into a spring, its two arms lashed with cord to two
 * pale knapped-stone blades that splay a little open, their honed edges
 * facing each other. Follows the held-item convention (see
 * {@link HeldItemModel}): the hand closes round the arms just over the
 * loop, at the origin, and the blades run up +Y.
 */
export default function ShearsModel(): ReactElement {
  const bladeBase = ARM_LENGTH;
  return (
    <group position={[0, 0.01, 0]}>
      {/* The spring: a half loop of bent wood under the hand */}
      <mesh rotation={[0, 0, Math.PI]}>
        <torusGeometry args={[SPRING_RADIUS, WOOD_THICKNESS / 2, 6, 12, Math.PI]} />
        <meshStandardMaterial color={SHEARS_MODEL_LOOK.wood} roughness={0.75} />
      </mesh>
      {[-1, 1].map((side) => (
        <group key={side} position={[(side * ARM_SPACING) / 2, 0, 0]}>
          {/* An arm of the spring */}
          <mesh position={[0, ARM_LENGTH / 2, 0]}>
            <cylinderGeometry args={[WOOD_THICKNESS / 2, WOOD_THICKNESS / 2, ARM_LENGTH, 6]} />
            <meshStandardMaterial color={side < 0 ? SHEARS_MODEL_LOOK.wood : SHEARS_MODEL_LOOK.wood_shade} roughness={0.75} />
          </mesh>
          {/* The cord lashing the blade on */}
          <mesh position={[0, bladeBase - 0.006, 0]}>
            <cylinderGeometry args={[WOOD_THICKNESS * 0.85, WOOD_THICKNESS * 0.85, 0.018, 8]} />
            <meshStandardMaterial color={SHEARS_MODEL_LOOK.lashing} roughness={0.9} />
          </mesh>
          {/* The blade, splayed outwards a little, tapering to its point */}
          <group position={[0, bladeBase, 0]} rotation={[0, 0, -side * BLADE_SPLAY_RADIANS]}>
            <mesh position={[0, BLADE_LENGTH / 2, 0]}>
              <boxGeometry args={[BLADE_WIDTH, BLADE_LENGTH, BLADE_THICKNESS]} />
              <meshStandardMaterial color={SHEARS_MODEL_LOOK.blade} roughness={0.55} />
            </mesh>
            {/* The honed edge along its inner side */}
            <mesh position={[(-side * BLADE_WIDTH) / 2, BLADE_LENGTH / 2, 0]}>
              <boxGeometry args={[0.004, BLADE_LENGTH * 0.94, BLADE_THICKNESS * 0.8]} />
              <meshStandardMaterial color={SHEARS_MODEL_LOOK.edge} roughness={0.4} />
            </mesh>
            {/* The knapped point */}
            <mesh position={[(side * BLADE_WIDTH) / 4, BLADE_LENGTH + 0.012, 0]} rotation={[0, 0, side * 0.5]}>
              <boxGeometry args={[BLADE_WIDTH * 0.6, 0.03, BLADE_THICKNESS]} />
              <meshStandardMaterial color={SHEARS_MODEL_LOOK.blade} roughness={0.55} />
            </mesh>
          </group>
        </group>
      ))}
    </group>
  );
}
