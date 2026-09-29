"use client";

import type { ReactElement } from "react";
import { extend } from "@react-three/fiber";
import { Mesh, MeshStandardMaterial, SphereGeometry } from "three";

extend({ Mesh, MeshStandardMaterial, SphereGeometry });

// Palette mirrors the hotbar icon (game/world/textures/farming-sprites.ts)
const SEED_COLOR = "#d6b260";
const SEED_SHADE_COLOR = "#a8803a";

/** Where each seed of the pinch sits above the fist, and which colour. */
const SEEDS: readonly { at: readonly [number, number, number]; shaded: boolean }[] = [
  { at: [0, 0.05, 0], shaded: false },
  { at: [0.035, 0.045, 0.02], shaded: true },
  { at: [-0.03, 0.045, 0.025], shaded: false },
  { at: [0.015, 0.075, -0.02], shaded: false },
  { at: [-0.02, 0.07, -0.025], shaded: true },
  { at: [0.01, 0.095, 0.01], shaded: false },
];

/**
 * 3D model for the `wheat_seeds` item: a small pinch of grain-shaped seeds
 * cupped above the fist. Follows the held-item convention (see
 * {@link HeldItemModel}): grip at the origin, the seeds above it on +Y.
 */
export default function SeedsModel(): ReactElement {
  return (
    <group>
      {SEEDS.map(({ at, shaded }, index) => (
        <mesh key={index} position={[at[0], at[1], at[2]]} scale={[0.6, 1, 0.6]}>
          <sphereGeometry args={[0.022, 6, 5]} />
          <meshStandardMaterial color={shaded ? SEED_SHADE_COLOR : SEED_COLOR} roughness={0.8} />
        </mesh>
      ))}
    </group>
  );
}
