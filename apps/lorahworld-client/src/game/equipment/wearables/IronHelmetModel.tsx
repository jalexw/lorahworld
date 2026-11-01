"use client";

import { useMemo, type ReactElement } from "react";
import { extend } from "@react-three/fiber";
import { BoxGeometry, Color, CylinderGeometry, Mesh, MeshStandardMaterial, SphereGeometry, TorusGeometry } from "three";
import type { WearableModelProps } from "../WearableModelProps";
import {
  PLATE_METALNESS,
  PLATE_ROUGHNESS,
  PLATE_TRIM_SHADE,
} from "../torso-wear-styles";
import {
  IRON_HELMET_BAND_BOTTOM_Y,
  IRON_HELMET_BAND_HEIGHT,
  IRON_HELMET_DOME_RADIUS,
  IRON_HELMET_KNOB_RADIUS,
  ironHelmetDomeRadiusAt,
} from "./iron-helmet-geometry";

extend({ BoxGeometry, CylinderGeometry, Mesh, MeshStandardMaterial, SphereGeometry, TorusGeometry });

/** How far round from the top the dome reaches: down to the band. */
const DOME_REACH: number = Math.acos(IRON_HELMET_BAND_BOTTOM_Y / IRON_HELMET_DOME_RADIUS);
const BAND_MID_Y: number = IRON_HELMET_BAND_BOTTOM_Y + IRON_HELMET_BAND_HEIGHT / 2;
const RIB_COUNT: number = 4;
const RIVET_COUNT: number = 12;
/** The nose guard: a bar from the band down between the eyes, in front of the face. */
const NASAL_TOP_Y: number = IRON_HELMET_BAND_BOTTOM_Y + 0.02;
const NASAL_LENGTH: number = 0.3;
const NASAL_Z: number = 0.74;

/**
 * An iron helmet: the plate dome, a darker brow band studded with rivets,
 * raised ribs over the top to a knob, and a nose guard. Polished metal in
 * the item's colour.
 */
export default function IronHelmetModel({ color }: WearableModelProps): ReactElement {
  const trim: string = useMemo(
    () => `#${new Color(color).multiplyScalar(PLATE_TRIM_SHADE).getHexString()}`,
    [color],
  );
  const bandRadius: number = ironHelmetDomeRadiusAt(BAND_MID_Y) + 0.02;
  const metal = { metalness: PLATE_METALNESS, roughness: PLATE_ROUGHNESS };
  return (
    <>
      <mesh>
        <sphereGeometry args={[IRON_HELMET_DOME_RADIUS, 28, 14, 0, Math.PI * 2, 0, DOME_REACH]} />
        <meshStandardMaterial color={color} {...metal} />
      </mesh>
      <mesh position={[0, BAND_MID_Y, 0]}>
        <cylinderGeometry
          args={[
            ironHelmetDomeRadiusAt(IRON_HELMET_BAND_BOTTOM_Y + IRON_HELMET_BAND_HEIGHT) + 0.02,
            ironHelmetDomeRadiusAt(IRON_HELMET_BAND_BOTTOM_Y) + 0.02,
            IRON_HELMET_BAND_HEIGHT,
            28,
            1,
            true,
          ]}
        />
        <meshStandardMaterial color={trim} {...metal} />
      </mesh>
      {Array.from({ length: RIVET_COUNT }, (_, index) => {
        const angle: number = (index / RIVET_COUNT) * Math.PI * 2;
        return (
          <mesh
            key={`rivet-${index}`}
            position={[Math.sin(angle) * bandRadius, BAND_MID_Y, Math.cos(angle) * bandRadius]}
          >
            <sphereGeometry args={[0.022, 6, 4]} />
            <meshStandardMaterial color={color} {...metal} />
          </mesh>
        );
      })}
      {Array.from({ length: RIB_COUNT }, (_, index) => (
        // Each rib is an arc over the top from the band on one side to the
        // band on the other (turned to start at the band)
        <mesh
          key={`rib-${index}`}
          rotation={[0, (index / RIB_COUNT) * Math.PI + Math.PI / 4, Math.PI / 2 - DOME_REACH]}
        >
          <torusGeometry args={[IRON_HELMET_DOME_RADIUS + 0.005, 0.022, 6, 32, 2 * DOME_REACH]} />
          <meshStandardMaterial color={trim} {...metal} />
        </mesh>
      ))}
      <mesh position={[0, IRON_HELMET_DOME_RADIUS, 0]}>
        <sphereGeometry args={[IRON_HELMET_KNOB_RADIUS, 10, 8]} />
        <meshStandardMaterial color={trim} {...metal} />
      </mesh>
      <mesh position={[0, NASAL_TOP_Y - NASAL_LENGTH / 2, NASAL_Z]} rotation={[-0.12, 0, 0]}>
        <boxGeometry args={[0.07, NASAL_LENGTH, 0.035]} />
        <meshStandardMaterial color={trim} {...metal} />
      </mesh>
    </>
  );
}
