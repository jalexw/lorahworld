"use client";

import type { ReactElement } from "react";
import { extend } from "@react-three/fiber";
import { Mesh, MeshStandardMaterial, SphereGeometry } from "three";
import { BERRY_COLOR, BUSH_FOLIAGE_COLOR } from "@/game/world/blocks/block-colors";

extend({ SphereGeometry, Mesh, MeshStandardMaterial });

const BERRY_RADIUS = 0.04;
/** How far above the fist the bunch is held. */
const BUNCH_LIFT = 0.05;

/** Where each berry of the bunch sits, relative to the bunch's centre. */
const BERRY_OFFSETS: readonly [number, number, number][] = [
  [0, 0, 0],
  [0.06, 0.02, 0.03],
  [-0.055, 0.03, 0.02],
  [0.02, 0.06, -0.04],
  [-0.02, 0.05, 0.05],
  [0.04, -0.02, -0.05],
];

/**
 * 3D model for the `berries` item: a little bunch of berries with a leaf,
 * matching the berries on a berry bush and the hotbar icon. Follows the
 * held-item convention (see {@link HeldItemModel}): grip at the origin, the
 * bunch resting just above the fist.
 */
export default function BerriesModel(): ReactElement {
  return (
    <group position={[0, BUNCH_LIFT + BERRY_RADIUS, 0]}>
      {BERRY_OFFSETS.map((offset, index) => (
        <mesh key={index} position={offset}>
          <sphereGeometry args={[BERRY_RADIUS, 8, 6]} />
          <meshStandardMaterial color={BERRY_COLOR} roughness={0.55} />
        </mesh>
      ))}
      {/* A leaf still attached to the top of the bunch */}
      <mesh position={[0, 0.1, 0.01]} rotation={[0.4, 0, 0.3]} scale={[0.6, 0.25, 1.3]}>
        <sphereGeometry args={[0.05, 8, 6]} />
        <meshStandardMaterial color={BUSH_FOLIAGE_COLOR} roughness={0.8} />
      </mesh>
    </group>
  );
}
