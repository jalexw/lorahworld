"use client";

import type { ReactElement } from "react";
import ArrowMesh, { ARROW_LENGTH } from "./ArrowMesh";

/** How far below the grip the bundle's nocks hang. */
const BELOW_GRIP = ARROW_LENGTH * 0.4;

/**
 * 3D model for the `arrow` item: a loose bundle of three arrows, heads up.
 *
 * Follows the held-item convention (see `HeldItemModel`): the grip point
 * sits at the origin and the bundle extends along +Y (each arrow is laid
 * along +Z by `ArrowMesh`, so it is turned a quarter about X).
 */
export default function ArrowItemModel(): ReactElement {
  return (
    <group position={[0, -BELOW_GRIP, 0]}>
      {[
        { x: 0, z: 0, lean: 0 },
        { x: 0.035, z: 0.02, lean: 0.07 },
        { x: -0.03, z: 0.025, lean: -0.06 },
      ].map(({ x, z, lean }) => (
        <group key={`${x}:${z}`} position={[x, 0, z]} rotation={[-Math.PI / 2, 0, lean]}>
          <ArrowMesh />
        </group>
      ))}
    </group>
  );
}
