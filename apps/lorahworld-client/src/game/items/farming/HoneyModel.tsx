"use client";

import type { ReactElement } from "react";
import { extend } from "@react-three/fiber";
import { CylinderGeometry, Mesh, MeshStandardMaterial, SphereGeometry } from "three";

extend({ CylinderGeometry, Mesh, MeshStandardMaterial, SphereGeometry });

// Palette mirrors the hotbar icon (game/world/textures/farming-sprites.ts)
const POT_COLOR = "#8c5430";
const POT_LIP_COLOR = "#b07042";
const HONEY_COLOR = "#eca820";

const POT_HEIGHT = 0.13;
const POT_RADIUS = 0.07;

/**
 * 3D model for the `honey` item: a squat clay pot brimming with golden
 * honey, a drip running down its side. Follows the held-item convention
 * (see {@link HeldItemModel}): grip at the origin, the pot sitting above
 * the fist on +Y.
 */
export default function HoneyModel(): ReactElement {
  const base = 0.02;
  return (
    <group>
      {/* The pot: a swelling belly narrowing to the lip */}
      <mesh position={[0, base + POT_HEIGHT / 2, 0]} scale={[1, 1, 1]}>
        <sphereGeometry args={[POT_RADIUS, 12, 10]} />
        <meshStandardMaterial color={POT_COLOR} roughness={0.7} />
      </mesh>
      <mesh position={[0, base + POT_HEIGHT - 0.005, 0]}>
        <cylinderGeometry args={[POT_RADIUS * 0.72, POT_RADIUS * 0.62, 0.04, 12]} />
        <meshStandardMaterial color={POT_LIP_COLOR} roughness={0.7} />
      </mesh>
      {/* The honey brimming at the lip, glossy */}
      <mesh position={[0, base + POT_HEIGHT + 0.017, 0]}>
        <cylinderGeometry args={[POT_RADIUS * 0.66, POT_RADIUS * 0.66, 0.012, 12]} />
        <meshStandardMaterial color={HONEY_COLOR} roughness={0.2} />
      </mesh>
      {/* A drip down the side */}
      <mesh position={[POT_RADIUS * 0.7, base + POT_HEIGHT - 0.01, 0]} scale={[1, 2.2, 1]}>
        <sphereGeometry args={[0.013, 6, 5]} />
        <meshStandardMaterial color={HONEY_COLOR} roughness={0.2} />
      </mesh>
    </group>
  );
}
