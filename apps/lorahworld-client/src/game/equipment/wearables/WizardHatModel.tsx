"use client";

import type { ReactElement } from "react";
import { extend } from "@react-three/fiber";
import { ConeGeometry, CylinderGeometry, Mesh, MeshStandardMaterial } from "three";
import type { WearableModelProps } from "../WearableModelProps";
import {
  WIZARD_HAT_BRIM_RADIUS,
  WIZARD_HAT_BRIM_THICKNESS,
  WIZARD_HAT_BRIM_Y,
  WIZARD_HAT_CONE_CENTER_Y,
  WIZARD_HAT_CONE_HEIGHT,
  WIZARD_HAT_CONE_RADIUS,
  WIZARD_HAT_CONE_TILT_RADIANS,
} from "./wizard-hat-geometry";

extend({ ConeGeometry, CylinderGeometry, Mesh, MeshStandardMaterial });

/** The band round the cone's base: a lighter, brighter shade of the hat. */
const HAT_BAND_COLOR = "#8b3dcf";

/**
 * A pointed wizard's hat worn on the character rig's head: a wide brim
 * perched on the crown and a tall cone that leans back a little, authored
 * in head space (see `wizard-hat-geometry.ts`) so it scales with the head
 * and nods along with it. Drawn in the item's dye.
 */
export default function WizardHatModel({ color }: WearableModelProps): ReactElement {
  return (
    <>
      <mesh position={[0, WIZARD_HAT_BRIM_Y, 0]}>
        <cylinderGeometry
          args={[WIZARD_HAT_BRIM_RADIUS, WIZARD_HAT_BRIM_RADIUS, WIZARD_HAT_BRIM_THICKNESS, 14]}
        />
        <meshStandardMaterial color={color} roughness={0.8} />
      </mesh>
      <group rotation={[WIZARD_HAT_CONE_TILT_RADIANS, 0, 0]}>
        <mesh position={[0, WIZARD_HAT_CONE_CENTER_Y, 0]}>
          <coneGeometry args={[WIZARD_HAT_CONE_RADIUS, WIZARD_HAT_CONE_HEIGHT, 12]} />
          <meshStandardMaterial color={color} roughness={0.8} />
        </mesh>
        {/* A band round the base of the cone */}
        <mesh position={[0, WIZARD_HAT_CONE_CENTER_Y - WIZARD_HAT_CONE_HEIGHT / 2 + 0.07, 0]}>
          <cylinderGeometry
            args={[WIZARD_HAT_CONE_RADIUS * 0.9, WIZARD_HAT_CONE_RADIUS * 1.02, 0.12, 12]}
          />
          <meshStandardMaterial color={HAT_BAND_COLOR} roughness={0.6} />
        </mesh>
      </group>
    </>
  );
}
