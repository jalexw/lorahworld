"use client";

import type { ReactElement } from "react";
import { extend } from "@react-three/fiber";
import {
  CylinderGeometry,
  Mesh,
  MeshStandardMaterial,
  SphereGeometry,
  TorusGeometry,
} from "three";
import { wandShaftRadiusAt } from "../wand-dimensions";
import type { IWandModelLook } from "../wand-palettes";
import { getWandAccentMarks, type IWandAccentMark } from "./wand-accent-marks";

extend({ CylinderGeometry, Mesh, MeshStandardMaterial, SphereGeometry, TorusGeometry });

/** One accent mark on the shaft, in the accent's colour. */
function AccentMark({ mark, color }: { mark: IWandAccentMark; color: string }): ReactElement {
  const radius: number = wandShaftRadiusAt(mark.y);
  const material = (
    <meshStandardMaterial
      color={color}
      emissive={mark.glow ? color : "#000000"}
      emissiveIntensity={mark.glow ? 1.4 : 0}
      roughness={0.6}
    />
  );
  if (mark.shape === "band") {
    return (
      <mesh position={[0, mark.y, 0]}>
        <cylinderGeometry args={[radius + 0.0015, radius + 0.0015, mark.size, 8]} />
        {material}
      </mesh>
    );
  }
  if (mark.shape === "wire") {
    return (
      <mesh position={[0, mark.y, 0]} rotation={[Math.PI / 2 + 0.35, 0, mark.angle]}>
        <torusGeometry args={[radius + 0.001, mark.size, 4, 12]} />
        <meshStandardMaterial color={color} metalness={0.8} roughness={0.3} />
      </mesh>
    );
  }
  const out: number = radius + mark.offset;
  return (
    <mesh position={[Math.sin(mark.angle) * out, mark.y, Math.cos(mark.angle) * out]}>
      <sphereGeometry args={[mark.size, 6, 5]} />
      {material}
    </mesh>
  );
}

/** The wand's accent marks — bark flecks, rime, wire, embers, knots, buds. */
export default function WandAccents({ look }: { look: IWandModelLook }): ReactElement {
  return (
    <group>
      {getWandAccentMarks(look.accent).map((mark, index) => (
        <AccentMark key={index} mark={mark} color={look.accent_color} />
      ))}
    </group>
  );
}
