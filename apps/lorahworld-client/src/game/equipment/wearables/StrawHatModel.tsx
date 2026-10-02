"use client";

import type { ReactElement } from "react";
import { extend } from "@react-three/fiber";
import { CylinderGeometry, Mesh, MeshStandardMaterial, TorusGeometry } from "three";
import type { WearableModelProps } from "../WearableModelProps";
import {
  STRAW_HAT_BRIM_RADIUS,
  STRAW_HAT_BRIM_THICKNESS,
  STRAW_HAT_BRIM_Y,
  STRAW_HAT_CROWN_BASE_Y,
  STRAW_HAT_CROWN_HEIGHT,
  STRAW_HAT_CROWN_RADIUS,
  STRAW_HAT_CROWN_TOP_SCALE,
} from "./straw-hat-geometry";

extend({ CylinderGeometry, Mesh, MeshStandardMaterial, TorusGeometry });

const RIBBON_COLOR = "#7a2828";

/**
 * A wide-brimmed straw hat worn on the rig's head, authored in head space:
 * a flat brim, a low tapered crown and a ribbon round its base.
 */
export default function StrawHatModel({ color }: WearableModelProps): ReactElement {
  return (
    <>
      <mesh position={[0, STRAW_HAT_BRIM_Y, 0]}>
        <cylinderGeometry
          args={[STRAW_HAT_BRIM_RADIUS, STRAW_HAT_BRIM_RADIUS * 0.96, STRAW_HAT_BRIM_THICKNESS, 18]}
        />
        <meshStandardMaterial color={color} roughness={0.95} />
      </mesh>
      <mesh position={[0, STRAW_HAT_CROWN_BASE_Y + STRAW_HAT_CROWN_HEIGHT / 2, 0]}>
        <cylinderGeometry
          args={[
            STRAW_HAT_CROWN_RADIUS * STRAW_HAT_CROWN_TOP_SCALE,
            STRAW_HAT_CROWN_RADIUS,
            STRAW_HAT_CROWN_HEIGHT,
            16,
          ]}
        />
        <meshStandardMaterial color={color} roughness={0.95} />
      </mesh>
      <mesh
        position={[0, STRAW_HAT_CROWN_BASE_Y + 0.07, 0]}
        rotation={[Math.PI / 2, 0, 0]}
      >
        <torusGeometry args={[STRAW_HAT_CROWN_RADIUS * 0.99, 0.035, 8, 24]} />
        <meshStandardMaterial color={RIBBON_COLOR} roughness={0.7} />
      </mesh>
    </>
  );
}
