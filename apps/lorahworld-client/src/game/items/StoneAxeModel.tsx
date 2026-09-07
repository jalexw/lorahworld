"use client";

import type { ReactElement } from "react";
import { extend } from "@react-three/fiber";
import {
  BoxGeometry,
  CylinderGeometry,
  Mesh,
  MeshStandardMaterial,
  SphereGeometry,
} from "three";

extend({
  BoxGeometry,
  CylinderGeometry,
  SphereGeometry,
  Mesh,
  MeshStandardMaterial,
});

// Palette mirrors the hotbar pixel art icon (public/items/stone_axe.png)
const HAFT_COLOR = "#8a5a2b";
const HAFT_SHADE_COLOR = "#6b4420";
const HEAD_COLOR = "#8a8580";
const HEAD_EDGE_COLOR = "#aca8a2";
const LASHING_COLOR = "#5c4a2e";

const HAFT_LENGTH = 0.8;
/** How much of the haft hangs below the grip point (the origin). */
const HAFT_BELOW_GRIP = 0.28;

/**
 * 3D model for the `stone_axe` item, shown while a character holds it: a
 * straight wooden haft with a chipped flint head lashed to the top, the
 * blade facing forward (+Z) so a swing leads with the edge.
 *
 * Follows the held-item convention (see {@link HeldItemModel}): the grip
 * point sits at the origin and the axe extends along the +Y axis.
 */
export default function StoneAxeModel(): ReactElement {
  const haftCenterY: number = HAFT_LENGTH / 2 - HAFT_BELOW_GRIP;
  const haftTopY: number = HAFT_LENGTH - HAFT_BELOW_GRIP;
  const headY: number = haftTopY - 0.1;

  return (
    <group>
      {/* Haft: a straight shaft, slightly thicker at the grip end */}
      <mesh position={[0, haftCenterY, 0]}>
        <cylinderGeometry args={[0.035, 0.05, HAFT_LENGTH, 8]} />
        <meshStandardMaterial color={HAFT_COLOR} roughness={0.9} />
      </mesh>
      <mesh position={[0, -HAFT_BELOW_GRIP, 0]}>
        <sphereGeometry args={[0.05, 8, 8]} />
        <meshStandardMaterial color={HAFT_SHADE_COLOR} roughness={0.9} />
      </mesh>

      {/* Flint head: a wedge tapering to the edge, sitting across the haft */}
      <group position={[0, headY, 0.07]}>
        <mesh>
          <boxGeometry args={[0.07, 0.16, 0.2]} />
          <meshStandardMaterial color={HEAD_COLOR} roughness={0.7} />
        </mesh>
        {/* The chipped edge, a thinner lighter slab at the front */}
        <mesh position={[0, 0, 0.13]}>
          <boxGeometry args={[0.04, 0.2, 0.06]} />
          <meshStandardMaterial color={HEAD_EDGE_COLOR} roughness={0.55} />
        </mesh>
      </group>

      {/* Lashing binding the head to the haft */}
      <mesh position={[0, headY, 0]}>
        <cylinderGeometry args={[0.055, 0.055, 0.1, 8]} />
        <meshStandardMaterial color={LASHING_COLOR} roughness={1} />
      </mesh>
    </group>
  );
}
