"use client";

import type { ReactElement } from "react";
import { extend } from "@react-three/fiber";
import { CylinderGeometry, DoubleSide, Mesh, MeshStandardMaterial, SphereGeometry, TorusGeometry } from "three";
import type { DyeItemTypeId } from "@lorahworld/common/Inventory";
import { DYE_POUCH_MODEL_LOOKS } from "./wool-palettes";

extend({ CylinderGeometry, Mesh, MeshStandardMaterial, SphereGeometry, TorusGeometry });

const POUCH_RADIUS = 0.055;
/** Where the pouch's belly sits over the fist, and its gathered neck above it. */
const BELLY_Y = 0.06;
const NECK_Y = BELLY_Y + POUCH_RADIUS * 0.85;

export interface IDyePouchModelProps {
  item_type_id: DyeItemTypeId;
}

/**
 * 3D model for a dye: a little linen pouch, tied at the neck with a cord,
 * its mouth opened on a heap of powder in the dye's colour — the pouch of
 * its hotbar icon. Follows the held-item convention (see
 * {@link HeldItemModel}): grip at the origin, the pouch above it on +Y.
 */
export default function DyePouchModel({ item_type_id }: IDyePouchModelProps): ReactElement {
  const look = DYE_POUCH_MODEL_LOOKS[item_type_id];
  return (
    <group>
      {/* The belly of the pouch, a little squat */}
      <mesh position={[0, BELLY_Y, 0]} scale={[1, 0.9, 1]}>
        <sphereGeometry args={[POUCH_RADIUS, 12, 10]} />
        <meshStandardMaterial color={look.linen} roughness={0.95} />
      </mesh>
      {/* The gathered neck, flaring open at the mouth */}
      <mesh position={[0, NECK_Y + 0.01, 0]}>
        <cylinderGeometry args={[POUCH_RADIUS * 0.62, POUCH_RADIUS * 0.4, 0.035, 12, 1, true]} />
        <meshStandardMaterial color={look.linen_shade} roughness={0.95} side={DoubleSide} />
      </mesh>
      {/* The cord tied round it */}
      <mesh position={[0, NECK_Y, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[POUCH_RADIUS * 0.42, 0.005, 6, 14]} />
        <meshStandardMaterial color={look.cord} roughness={0.9} />
      </mesh>
      {/* The heap of powder in its mouth */}
      <mesh position={[0, NECK_Y + 0.024, 0]} scale={[1, 0.6, 1]}>
        <sphereGeometry args={[POUCH_RADIUS * 0.56, 10, 8, 0, Math.PI * 2, 0, Math.PI / 2]} />
        <meshStandardMaterial color={look.powder} roughness={1} />
      </mesh>
      <mesh position={[-0.008, NECK_Y + 0.036, 0.006]}>
        <sphereGeometry args={[POUCH_RADIUS * 0.22, 8, 6]} />
        <meshStandardMaterial color={look.powder_light} roughness={1} />
      </mesh>
    </group>
  );
}
