"use client";

import type { ReactElement } from "react";
import { extend } from "@react-three/fiber";
import { CylinderGeometry, Mesh, MeshStandardMaterial, SphereGeometry } from "three";

extend({ CylinderGeometry, Mesh, MeshStandardMaterial, SphereGeometry });

// Palette mirrors the hotbar icon (game/world/textures/farming-sprites.ts)
const STRAW_COLOR = "#d6b648";
const EAR_COLOR = "#f4d870";
const TWINE_COLOR = "#964030";

const STALK_LENGTH = 0.42;
/** How much of the sheaf is below the grip (the cut ends). */
const BELOW_GRIP = 0.08;

/** The stalks of the sheaf: their lean (radians about z, then x) and ear height. */
const STALKS: readonly { lean: readonly [number, number]; ear: number }[] = [
  { lean: [0, 0], ear: 1 },
  { lean: [0.12, 0.05], ear: 0.95 },
  { lean: [-0.12, 0.04], ear: 0.97 },
  { lean: [0.05, -0.12], ear: 0.93 },
  { lean: [-0.06, -0.1], ear: 0.98 },
  { lean: [0.02, 0.13], ear: 0.94 },
];

/**
 * 3D model for the `wheat` item: a sheaf of golden stalks bound with twine
 * just above the fist, the ears fanning out at the top. Follows the
 * held-item convention (see {@link HeldItemModel}): grip at the origin,
 * stalks up the +Y axis.
 */
export default function WheatModel(): ReactElement {
  return (
    <group>
      {STALKS.map(({ lean, ear }, index) => (
        <group key={index} rotation={[lean[1], 0, lean[0]]}>
          <mesh position={[0, STALK_LENGTH * ear / 2 - BELOW_GRIP, 0]}>
            <cylinderGeometry args={[0.008, 0.008, STALK_LENGTH * ear, 5]} />
            <meshStandardMaterial color={STRAW_COLOR} roughness={0.9} />
          </mesh>
          <mesh position={[0, STALK_LENGTH * ear - BELOW_GRIP + 0.035, 0]} scale={[0.7, 1.8, 0.7]}>
            <sphereGeometry args={[0.022, 6, 5]} />
            <meshStandardMaterial color={EAR_COLOR} roughness={0.8} />
          </mesh>
        </group>
      ))}
      {/* The twine binding the sheaf */}
      <mesh position={[0, 0.06, 0]}>
        <cylinderGeometry args={[0.03, 0.03, 0.025, 8]} />
        <meshStandardMaterial color={TWINE_COLOR} roughness={1} />
      </mesh>
    </group>
  );
}
