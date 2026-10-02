"use client";

import type { ReactElement } from "react";
import { extend } from "@react-three/fiber";
import {
  ConeGeometry,
  CylinderGeometry,
  Mesh,
  MeshStandardMaterial,
  SphereGeometry,
} from "three";
import type { WearableModelProps } from "../WearableModelProps";
import {
  WIZARD_HAT_BRIM_RADIUS,
  WIZARD_HAT_BRIM_THICKNESS,
  WIZARD_HAT_BRIM_Y,
  WIZARD_HAT_CONE_CENTER_Y,
  WIZARD_HAT_CROWN_BASE_RADIUS,
  WIZARD_HAT_CROWN_BASE_Y,
  WIZARD_HAT_CROWN_HEIGHT,
  WIZARD_HAT_CROWN_TOP_RADIUS,
  WIZARD_HAT_CROWN_TOP_Y,
  WIZARD_HAT_TIP_HEIGHT,
  WIZARD_HAT_TIP_TILT_RADIANS,
} from "./wizard-hat-geometry";

extend({ ConeGeometry, CylinderGeometry, Mesh, MeshStandardMaterial, SphereGeometry });

/** The band round the crown's base: a lighter, brighter shade of the hat. */
const HAT_BAND_COLOR = "#8b3dcf";

/**
 * A pointed wizard's hat worn on the character rig's head: a wide brim
 * perched on the crown, a straight crown over the head and a tip bent back
 * off its top, authored in head space (see `wizard-hat-geometry.ts`) so it
 * scales with the head and nods along with it. Drawn in the item's dye.
 */
export default function WizardHatModel({ color }: WearableModelProps): ReactElement {
  return (
    <>
      <mesh position={[0, WIZARD_HAT_BRIM_Y, 0]}>
        <cylinderGeometry
          args={[WIZARD_HAT_BRIM_RADIUS, WIZARD_HAT_BRIM_RADIUS, WIZARD_HAT_BRIM_THICKNESS, 18]}
        />
        <meshStandardMaterial color={color} roughness={0.8} />
      </mesh>
      <mesh position={[0, WIZARD_HAT_CONE_CENTER_Y, 0]}>
        <cylinderGeometry
          args={[
            WIZARD_HAT_CROWN_TOP_RADIUS,
            WIZARD_HAT_CROWN_BASE_RADIUS,
            WIZARD_HAT_CROWN_HEIGHT,
            16,
          ]}
        />
        <meshStandardMaterial color={color} roughness={0.8} />
      </mesh>
      {/* A band round the base of the crown */}
      <mesh position={[0, WIZARD_HAT_CROWN_BASE_Y + 0.07, 0]}>
        <cylinderGeometry
          args={[
            WIZARD_HAT_CROWN_BASE_RADIUS * 0.985,
            WIZARD_HAT_CROWN_BASE_RADIUS * 1.03,
            0.12,
            16,
          ]}
        />
        <meshStandardMaterial color={HAT_BAND_COLOR} roughness={0.6} />
      </mesh>
      {/* The tip bends back off the crown's top, round a rounded knuckle */}
      <group position={[0, WIZARD_HAT_CROWN_TOP_Y, 0]}>
        <mesh scale={[1, 0.45, 1]}>
          <sphereGeometry args={[WIZARD_HAT_CROWN_TOP_RADIUS, 16, 8]} />
          <meshStandardMaterial color={color} roughness={0.8} />
        </mesh>
        <group rotation={[WIZARD_HAT_TIP_TILT_RADIANS, 0, 0]}>
          <mesh position={[0, WIZARD_HAT_TIP_HEIGHT / 2, 0]}>
            <coneGeometry args={[WIZARD_HAT_CROWN_TOP_RADIUS, WIZARD_HAT_TIP_HEIGHT, 16]} />
            <meshStandardMaterial color={color} roughness={0.8} />
          </mesh>
        </group>
      </group>
    </>
  );
}
