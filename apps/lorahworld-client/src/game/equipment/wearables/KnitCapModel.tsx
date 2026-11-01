"use client";

import { useMemo, type ReactElement } from "react";
import { extend } from "@react-three/fiber";
import { Color, CylinderGeometry, IcosahedronGeometry, Mesh, MeshStandardMaterial, SphereGeometry } from "three";
import type { WearableModelProps } from "../WearableModelProps";
import {
  KNIT_CAP_CUFF_BOTTOM_Y,
  KNIT_CAP_CUFF_RADIUS,
  KNIT_CAP_CUFF_TOP_Y,
  KNIT_CAP_DOME_RADIUS,
  KNIT_CAP_DOME_STRETCH,
  KNIT_CAP_POM_RADIUS,
  KNIT_CAP_POM_Y,
} from "./knit-cap-geometry";

extend({ CylinderGeometry, IcosahedronGeometry, Mesh, MeshStandardMaterial, SphereGeometry });

/** How far round from the top the dome reaches: down inside the cuff. */
const DOME_REACH: number = Math.acos(0.5 / (KNIT_CAP_DOME_RADIUS * KNIT_CAP_DOME_STRETCH));

/**
 * A knit cap, dyed: the wool dome, the folded cuff a shade darker, and a
 * pom-pom a shade lighter. Built in head space like the other hats.
 */
export default function KnitCapModel({ color }: WearableModelProps): ReactElement {
  const shades = useMemo(() => {
    const base = new Color(color);
    return {
      cuff: `#${base.clone().multiplyScalar(0.82).getHexString()}`,
      pom: `#${base.clone().lerp(new Color("#ffffff"), 0.25).getHexString()}`,
    };
  }, [color]);
  const cuffHeight: number = KNIT_CAP_CUFF_TOP_Y - KNIT_CAP_CUFF_BOTTOM_Y;
  return (
    <>
      <mesh scale={[1, KNIT_CAP_DOME_STRETCH, 1]}>
        <sphereGeometry args={[KNIT_CAP_DOME_RADIUS, 24, 12, 0, Math.PI * 2, 0, DOME_REACH]} />
        <meshStandardMaterial color={color} roughness={1} />
      </mesh>
      <mesh position={[0, KNIT_CAP_CUFF_BOTTOM_Y + cuffHeight / 2, 0]}>
        <cylinderGeometry args={[KNIT_CAP_CUFF_RADIUS * 0.985, KNIT_CAP_CUFF_RADIUS, cuffHeight, 24]} />
        <meshStandardMaterial color={shades.cuff} roughness={1} />
      </mesh>
      <mesh position={[0, KNIT_CAP_POM_Y, 0]}>
        <icosahedronGeometry args={[KNIT_CAP_POM_RADIUS, 2]} />
        <meshStandardMaterial color={shades.pom} roughness={1} flatShading />
      </mesh>
    </>
  );
}
