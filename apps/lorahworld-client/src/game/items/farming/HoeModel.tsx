"use client";

import type { ReactElement } from "react";
import { extend } from "@react-three/fiber";
import { BoxGeometry, CylinderGeometry, Mesh, MeshStandardMaterial } from "three";

extend({ BoxGeometry, CylinderGeometry, Mesh, MeshStandardMaterial });

// Palette mirrors the hotbar icon (game/world/textures/farming-sprites.ts)
const HANDLE_COLOR = "#966838";
const LASHING_COLOR = "#5c4a2e";
const BLADE_COLOR = "#76767c";
const BLADE_EDGE_COLOR = "#aaacb2";

const HANDLE_LENGTH = 0.95;
/** How much of the handle hangs below the grip point (the origin). */
const HANDLE_BELOW_GRIP = 0.3;

/**
 * 3D model for the `hoe` item: a long wooden handle with a flat iron blade
 * set at a right angle across its top, the blade reaching forward (+Z) and
 * down the way a hoe bites the ground. Follows the held-item convention
 * (see {@link HeldItemModel}): grip at the origin, handle up the +Y axis.
 */
export default function HoeModel(): ReactElement {
  const topY: number = HANDLE_LENGTH - HANDLE_BELOW_GRIP;
  return (
    <group>
      <mesh position={[0, HANDLE_LENGTH / 2 - HANDLE_BELOW_GRIP, 0]}>
        <cylinderGeometry args={[0.03, 0.04, HANDLE_LENGTH, 8]} />
        <meshStandardMaterial color={HANDLE_COLOR} roughness={0.9} />
      </mesh>
      {/* The blade's socket, lashed to the handle */}
      <mesh position={[0, topY - 0.04, 0]}>
        <cylinderGeometry args={[0.045, 0.045, 0.08, 8]} />
        <meshStandardMaterial color={LASHING_COLOR} roughness={1} />
      </mesh>
      {/* The blade: a thin plate reaching forward, then angled down */}
      <mesh position={[0, topY - 0.02, 0.09]}>
        <boxGeometry args={[0.16, 0.035, 0.14]} />
        <meshStandardMaterial color={BLADE_COLOR} roughness={0.5} metalness={0.4} />
      </mesh>
      <mesh position={[0, topY - 0.07, 0.165]}>
        <boxGeometry args={[0.17, 0.1, 0.025]} />
        <meshStandardMaterial color={BLADE_EDGE_COLOR} roughness={0.4} metalness={0.5} />
      </mesh>
    </group>
  );
}
