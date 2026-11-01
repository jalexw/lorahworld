"use client";

import { useEffect, useMemo, type ReactElement } from "react";
import { extend } from "@react-three/fiber";
import { Color, Mesh, MeshStandardMaterial, SphereGeometry, TorusGeometry } from "three";
import {
  PLATE_METALNESS,
  PLATE_ROUGHNESS,
  PLATE_TRIM_SHADE,
} from "@/game/equipment/torso-wear-styles";

extend({ Mesh, MeshStandardMaterial });

export interface PauldronProps {
  color: string;
  /** The shoulder ball it caps. */
  radius: number;
  /** 1 for the right shoulder, -1 for the left. */
  side: 1 | -1;
}

/** How much bigger than the shoulder ball the pauldron's dome is. */
const DOME_GROWTH: number = 1.5;
/** How far round from its crown the dome reaches (a share of a half turn). */
const DOME_REACH: number = 0.56;
/** How far it leans out over the arm from straight up (radians). */
const OUTWARD_LEAN: number = 0.55;

/**
 * A rounded metal pauldron over the shoulder: a dome capping the shoulder
 * ball, leaning out over the top of the arm, with a darker rolled rim.
 * Rendered in the arm's animated group, so it lifts and swings with the
 * arm.
 */
export default function Pauldron({ color, radius, side }: PauldronProps): ReactElement {
  const geometries = useMemo(() => {
    const domeRadius: number = radius * DOME_GROWTH;
    const reach: number = Math.PI * DOME_REACH;
    const dome = new SphereGeometry(domeRadius, 18, 10, 0, Math.PI * 2, 0, reach).scale(1, 0.8, 1.05);
    const rimRadius: number = domeRadius * Math.sin(reach);
    const rim = new TorusGeometry(rimRadius, radius * 0.13, 6, 24)
      .rotateX(Math.PI / 2)
      .translate(0, domeRadius * Math.cos(reach) * 0.8, 0)
      .scale(1, 1, 1.05);
    return { dome, rim };
  }, [radius]);
  useEffect(
    () => () => {
      geometries.dome.dispose();
      geometries.rim.dispose();
    },
    [geometries],
  );
  const trim: string = `#${new Color(color).multiplyScalar(PLATE_TRIM_SHADE).getHexString()}`;
  return (
    <group position={[side * radius * 0.12, radius * 0.08, 0]} rotation={[0, 0, -side * OUTWARD_LEAN]}>
      <mesh geometry={geometries.dome} dispose={null}>
        <meshStandardMaterial color={color} metalness={PLATE_METALNESS} roughness={PLATE_ROUGHNESS} />
      </mesh>
      <mesh geometry={geometries.rim} dispose={null}>
        <meshStandardMaterial color={trim} metalness={PLATE_METALNESS} roughness={PLATE_ROUGHNESS} />
      </mesh>
    </group>
  );
}
