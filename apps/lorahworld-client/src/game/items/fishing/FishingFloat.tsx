"use client";

import type { ReactElement } from "react";
import { extend } from "@react-three/fiber";
import { Mesh, MeshStandardMaterial, SphereGeometry, CylinderGeometry } from "three";
import { FISHING_FLOAT_RADIUS, FISHING_ROD_COLORS } from "./fishing-rod-dimensions";

extend({ Mesh, MeshStandardMaterial, SphereGeometry, CylinderGeometry });

/**
 * The fishing float: a red cap over a white belly with a little stem on
 * top, drawn at `scale` of its size out on the water (the rod carries a
 * smaller one hooked to its guide). Its origin is the waterline.
 */
export default function FishingFloat({ scale = 1 }: { scale?: number }): ReactElement {
  const r: number = FISHING_FLOAT_RADIUS;
  return (
    <group scale={scale}>
      {/* The white belly, under the water's surface */}
      <mesh position={[0, -r * 0.15, 0]} scale={[1, 0.85, 1]}>
        <sphereGeometry args={[r, 12, 8, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2]} />
        <meshStandardMaterial color={FISHING_ROD_COLORS.float_white} roughness={0.45} />
      </mesh>
      {/* The red cap, above it */}
      <mesh position={[0, -r * 0.15, 0]} scale={[1, 1.1, 1]}>
        <sphereGeometry args={[r, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2]} />
        <meshStandardMaterial color={FISHING_ROD_COLORS.float_red} roughness={0.4} />
      </mesh>
      {/* The stem the line ties to */}
      <mesh position={[0, r * 1.05, 0]}>
        <cylinderGeometry args={[r * 0.12, r * 0.12, r * 0.6, 6]} />
        <meshStandardMaterial color={FISHING_ROD_COLORS.float_white} roughness={0.5} />
      </mesh>
    </group>
  );
}
