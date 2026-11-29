"use client";

import type { ReactElement } from "react";
import { extend } from "@react-three/fiber";
import { Mesh, MeshStandardMaterial, SphereGeometry } from "three";
import { WOOL_MODEL_LOOK } from "./wool-palettes";

extend({ Mesh, MeshStandardMaterial, SphereGeometry });

/** The tuft's puffs: where each sits over the fist, its radius and its shade. */
const PUFFS: readonly {
  at: readonly [number, number, number];
  r: number;
  color: keyof typeof WOOL_MODEL_LOOK;
}[] = [
  { at: [0, 0.07, 0], r: 0.05, color: "fleece" },
  { at: [0.045, 0.095, 0.012], r: 0.04, color: "light" },
  { at: [-0.042, 0.088, -0.01], r: 0.04, color: "fleece" },
  { at: [0.008, 0.125, -0.018], r: 0.038, color: "light" },
  { at: [-0.015, 0.06, 0.04], r: 0.034, color: "shade" },
  { at: [0.03, 0.05, -0.035], r: 0.032, color: "shade" },
  { at: [-0.032, 0.045, -0.03], r: 0.03, color: "deep" },
];

/**
 * 3D model for the `wool` item: a fluffy tuft of fleece — a cluster of
 * soft puffs in the white fleece's creams, the lowest a shade deeper — held
 * above the fist. Follows the held-item convention (see
 * {@link HeldItemModel}): grip at the origin, the tuft above it on +Y.
 */
export default function WoolModel(): ReactElement {
  return (
    <group>
      {PUFFS.map(({ at, r, color }, index) => (
        <mesh key={index} position={[at[0], at[1], at[2]]}>
          <sphereGeometry args={[r, 10, 8]} />
          <meshStandardMaterial color={WOOL_MODEL_LOOK[color]} roughness={0.95} />
        </mesh>
      ))}
    </group>
  );
}
