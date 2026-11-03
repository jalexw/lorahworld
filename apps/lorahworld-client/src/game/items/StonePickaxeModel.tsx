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

// Palette mirrors the hotbar pixel art icon (public/items/stone_pickaxe.png)
// and the stone axe's (StoneAxeModel)
const HAFT_COLOR = "#8a5a2b";
const HAFT_SHADE_COLOR = "#6b4420";
const HEAD_COLOR = "#8a8580";
const POINT_COLOR = "#aca8a2";
const LASHING_COLOR = "#5c4a2e";

const HAFT_LENGTH = 0.8;
/** How much of the haft hangs below the grip point (the origin). */
const HAFT_BELOW_GRIP = 0.28;
/** How far each pick reaches out from the haft, front and back. */
const PICK_REACH = 0.17;

/**
 * 3D model for the `stone_pickaxe` item, shown while a character holds it:
 * the stone axe's straight wooden haft with a flint head lashed crosswise
 * over its top, a pick tapering to a point in front (+Z, so a swing leads
 * with it) and a shorter one behind.
 *
 * Follows the held-item convention (see {@link HeldItemModel}): the grip
 * point sits at the origin and the pickaxe extends along the +Y axis.
 */
export default function StonePickaxeModel(): ReactElement {
  const haftCenterY: number = HAFT_LENGTH / 2 - HAFT_BELOW_GRIP;
  const haftTopY: number = HAFT_LENGTH - HAFT_BELOW_GRIP;
  const headY: number = haftTopY - 0.06;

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

      {/* Flint head: a block across the haft, a pick drawn out each way */}
      <group position={[0, headY, 0]}>
        <mesh>
          <boxGeometry args={[0.07, 0.08, 0.12]} />
          <meshStandardMaterial color={HEAD_COLOR} roughness={0.7} />
        </mesh>
        <mesh position={[0, -0.015, 0.06 + PICK_REACH / 2]} rotation={[Math.PI / 2 + 0.25, 0, 0]}>
          <coneGeometry args={[0.035, PICK_REACH, 6]} />
          <meshStandardMaterial color={POINT_COLOR} roughness={0.55} />
        </mesh>
        <mesh position={[0, -0.01, -0.06 - PICK_REACH * 0.35]} rotation={[-Math.PI / 2 - 0.2, 0, 0]}>
          <coneGeometry args={[0.032, PICK_REACH * 0.7, 6]} />
          <meshStandardMaterial color={POINT_COLOR} roughness={0.55} />
        </mesh>
      </group>

      {/* Lashing binding the head to the haft */}
      <mesh position={[0, headY - 0.06, 0]}>
        <cylinderGeometry args={[0.052, 0.052, 0.06, 8]} />
        <meshStandardMaterial color={LASHING_COLOR} roughness={1} />
      </mesh>
    </group>
  );
}
