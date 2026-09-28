"use client";

import type { ReactElement } from "react";
import { extend } from "@react-three/fiber";
import {
  BoxGeometry,
  ConeGeometry,
  CylinderGeometry,
  Mesh,
  MeshStandardMaterial,
} from "three";

extend({ BoxGeometry, ConeGeometry, CylinderGeometry, Mesh, MeshStandardMaterial });

// Palette mirrors the hotbar pixel art icon (public/items/arrow.png)
export const ARROW_SHAFT_COLOR = "#b98a52";
export const ARROW_HEAD_COLOR = "#5d6166";
export const ARROW_FLETCHING_COLOR = "#e9e4d8";
export const ARROW_FLETCHING_ACCENT_COLOR = "#c0392b";

/** An arrow's length in held-item units; `ArrowMesh` scales from it. */
export const ARROW_LENGTH = 0.78 as const satisfies number;

const SHAFT_RADIUS = 0.016;
const HEAD_LENGTH = 0.1;
const HEAD_RADIUS = 0.036;
const FLETCHING_LENGTH = 0.14;
const FLETCHING_HEIGHT = 0.045;
const FLETCHING_OFFSET = 0.03;

export interface ArrowMeshProps {
  /** Overall length (the proportions scale with it). */
  length?: number;
}

/**
 * One arrow lying along +Z: the nock end at the origin, the flint head at
 * `length` pointing +Z, three fletches (one dyed red, the cock feather)
 * around the shaft near the nock. Shared by the arrow on a drawn bow's
 * string, the arrows in the hand and on the ground, and the arrow in flight.
 */
export default function ArrowMesh({
  length = ARROW_LENGTH,
}: ArrowMeshProps): ReactElement {
  const scale: number = length / ARROW_LENGTH;
  const shaftLength: number = ARROW_LENGTH - HEAD_LENGTH;
  return (
    <group scale={[scale, scale, scale]}>
      {/* Shaft, laid along +Z */}
      <mesh position={[0, 0, shaftLength / 2]} rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[SHAFT_RADIUS, SHAFT_RADIUS, shaftLength, 6]} />
        <meshStandardMaterial color={ARROW_SHAFT_COLOR} roughness={0.8} />
      </mesh>
      {/* Flint head, pointing +Z */}
      <mesh
        position={[0, 0, shaftLength + HEAD_LENGTH / 2]}
        rotation={[Math.PI / 2, 0, 0]}
      >
        <coneGeometry args={[HEAD_RADIUS, HEAD_LENGTH, 4]} />
        <meshStandardMaterial color={ARROW_HEAD_COLOR} roughness={0.5} metalness={0.2} />
      </mesh>
      {/* Three fletches a third of a turn apart */}
      {[0, (2 * Math.PI) / 3, (4 * Math.PI) / 3].map((angle, index) => (
        <group key={angle} rotation={[0, 0, angle]}>
          <mesh position={[0, FLETCHING_HEIGHT / 2 + SHAFT_RADIUS, FLETCHING_OFFSET + FLETCHING_LENGTH / 2]}>
            <boxGeometry args={[0.006, FLETCHING_HEIGHT, FLETCHING_LENGTH]} />
            <meshStandardMaterial
              color={index === 0 ? ARROW_FLETCHING_ACCENT_COLOR : ARROW_FLETCHING_COLOR}
              roughness={0.9}
            />
          </mesh>
        </group>
      ))}
    </group>
  );
}
