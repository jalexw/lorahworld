"use client";

import type { ReactElement } from "react";
import { extend } from "@react-three/fiber";
import {
  ConeGeometry,
  CylinderGeometry,
  Mesh,
  MeshStandardMaterial,
  SphereGeometry,
} from "three";
import {
  BATTLEAXE_HAFT_BELOW_GRIP,
  BATTLEAXE_HAFT_LENGTH,
  BATTLEAXE_HEAD_Y,
  getBattleaxeBitGeometry,
  getBattleaxeEdgeGeometry,
} from "./battleaxe-geometry";

extend({
  ConeGeometry,
  CylinderGeometry,
  SphereGeometry,
  Mesh,
  MeshStandardMaterial,
});

// Palette mirrors the hotbar pixel art icon (public/items/iron_battleaxe.png,
// `game/world/textures/weapon-sprites.ts`)
const IRON_COLOR = "#969ca3";
const EDGE_COLOR = "#ced4da";
const DARK_IRON_COLOR = "#60656c";
const HAFT_COLOR = "#96683a";
const LEATHER_COLOR = "#462d1c";

/** Where the leather is wound round the haft, as [centre, length] above the grip. */
const LEATHER_WRAPS: readonly (readonly [number, number])[] = [
  [-0.02, 0.26],
  [BATTLEAXE_HEAD_Y - 0.17, 0.05],
];

/**
 * 3D model for the `iron_battleaxe` item, shown while a character holds
 * it: a long ash haft wound with leather at the grip, an iron butt cap, and
 * at its head a crescent bit — its honed edge facing forward (+Z), so a
 * swing leads with it — balanced by a spike on the back, with a short spike
 * capping the haft.
 *
 * Follows the held-item convention (see {@link HeldItemModel}): the grip
 * point sits at the origin and the axe extends along the +Y axis. The bit's
 * outline is drawn in its own plane and turned to face forward
 * (`battleaxe-geometry.ts`).
 */
export default function BattleaxeModel(): ReactElement {
  const haftCenterY: number = BATTLEAXE_HAFT_LENGTH / 2 - BATTLEAXE_HAFT_BELOW_GRIP;
  const haftTopY: number = BATTLEAXE_HAFT_LENGTH - BATTLEAXE_HAFT_BELOW_GRIP;
  return (
    <group>
      {/* Haft, a little thicker toward the butt */}
      <mesh position={[0, haftCenterY, 0]}>
        <cylinderGeometry args={[0.032, 0.038, BATTLEAXE_HAFT_LENGTH, 8]} />
        <meshStandardMaterial color={HAFT_COLOR} roughness={0.9} />
      </mesh>
      {LEATHER_WRAPS.map(([centerY, length]) => (
        <mesh key={centerY} position={[0, centerY, 0]}>
          <cylinderGeometry args={[0.042, 0.042, length, 8]} />
          <meshStandardMaterial color={LEATHER_COLOR} roughness={1} />
        </mesh>
      ))}
      {/* Butt cap */}
      <mesh position={[0, -BATTLEAXE_HAFT_BELOW_GRIP, 0]}>
        <sphereGeometry args={[0.045, 10, 8]} />
        <meshStandardMaterial color={DARK_IRON_COLOR} metalness={0.6} roughness={0.45} />
      </mesh>
      {/* The spike capping the haft */}
      <mesh position={[0, haftTopY + 0.06, 0]}>
        <coneGeometry args={[0.035, 0.12, 6]} />
        <meshStandardMaterial color={IRON_COLOR} metalness={0.7} roughness={0.35} />
      </mesh>

      <group position={[0, BATTLEAXE_HEAD_Y, 0]}>
        {/* The socket the head is forged round */}
        <mesh>
          <cylinderGeometry args={[0.048, 0.048, 0.2, 8]} />
          <meshStandardMaterial color={DARK_IRON_COLOR} metalness={0.6} roughness={0.45} />
        </mesh>
        {/* The crescent bit and its edge, turned so their outline's forward is +Z */}
        <group rotation={[0, -Math.PI / 2, 0]}>
          <mesh geometry={getBattleaxeBitGeometry()} dispose={null}>
            <meshStandardMaterial color={IRON_COLOR} metalness={0.7} roughness={0.35} />
          </mesh>
          <mesh geometry={getBattleaxeEdgeGeometry()} dispose={null}>
            <meshStandardMaterial color={EDGE_COLOR} metalness={0.8} roughness={0.25} />
          </mesh>
        </group>
        {/* The back spike, flattened to a blade's thickness */}
        <mesh position={[0, 0, -0.1]} rotation={[-Math.PI / 2, 0, 0]} scale={[0.5, 1, 1]}>
          <coneGeometry args={[0.05, 0.16, 4]} />
          <meshStandardMaterial color={IRON_COLOR} metalness={0.7} roughness={0.35} />
        </mesh>
      </group>
    </group>
  );
}
