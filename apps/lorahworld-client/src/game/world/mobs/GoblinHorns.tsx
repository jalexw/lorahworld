"use client";

import type { ReactElement } from "react";
import { extend } from "@react-three/fiber";
import { ConeGeometry, Mesh, MeshStandardMaterial } from "three";
import {
  GOBLIN_HORN_BASE_RADIUS,
  GOBLIN_HORN_LENGTH,
  GOBLIN_HORN_PLACEMENTS,
  type IGoblinHornPlacement,
} from "./goblin-rig";

extend({ ConeGeometry, Mesh, MeshStandardMaterial });

const HORN_COLOR = "#d9c9a3";

/**
 * A pair of bone-coloured horns worn on the character rig's head as its
 * `headAccessory`: authored in head space (see `goblin-rig.ts`), so they
 * scale with the goblin's head and nod along with it.
 */
export default function GoblinHorns(): ReactElement {
  return (
    <>
      {GOBLIN_HORN_PLACEMENTS.map(
        (placement: IGoblinHornPlacement, index: number) => (
          <mesh
            key={index}
            position={[...placement.position]}
            rotation={[...placement.rotation]}
          >
            <coneGeometry
              args={[GOBLIN_HORN_BASE_RADIUS, GOBLIN_HORN_LENGTH, 10]}
            />
            <meshStandardMaterial color={HORN_COLOR} roughness={0.55} />
          </mesh>
        ),
      )}
    </>
  );
}
