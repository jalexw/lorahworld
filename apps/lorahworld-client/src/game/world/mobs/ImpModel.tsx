"use client";

import type { ReactElement } from "react";
import { extend } from "@react-three/fiber";
import {
  ConeGeometry,
  Mesh,
  MeshStandardMaterial,
  SphereGeometry,
} from "three";
import type { MobModelProps } from "./MobModelProps";

extend({ Mesh, MeshStandardMaterial, SphereGeometry, ConeGeometry });

const IMP_COLOR = "#8c2f2f";
const IMP_SHADE_COLOR = "#5f1e1e";
const HORN_COLOR = "#e8d9b0";
const EYE_COLOR = "#ffc21a";
const PUPIL_COLOR = "#1a0c0c";

/**
 * A squat horned imp: round crimson body on stubby legs with glowing yellow
 * eyes. Sits on the ground with its origin at the base (matching the
 * server's mob position convention).
 */
export default function ImpModel({
  bodyMaterialRef,
}: MobModelProps): ReactElement {
  return (
    <group>
      {/* Stubby legs */}
      <mesh position={[-0.18, 0.14, 0]} scale={[1, 1.4, 1]}>
        <sphereGeometry args={[0.13, 8, 8]} />
        <meshStandardMaterial color={IMP_SHADE_COLOR} roughness={0.8} />
      </mesh>
      <mesh position={[0.18, 0.14, 0]} scale={[1, 1.4, 1]}>
        <sphereGeometry args={[0.13, 8, 8]} />
        <meshStandardMaterial color={IMP_SHADE_COLOR} roughness={0.8} />
      </mesh>

      {/* Round body */}
      <mesh position={[0, 0.62, 0]} scale={[1, 1.1, 0.95]}>
        <sphereGeometry args={[0.42, 16, 12]} />
        <meshStandardMaterial
          ref={bodyMaterialRef}
          color={IMP_COLOR}
          roughness={0.7}
        />
      </mesh>

      {/* Horns */}
      <mesh position={[-0.2, 1.12, 0]} rotation={[0, 0, 0.35]}>
        <coneGeometry args={[0.07, 0.26, 8]} />
        <meshStandardMaterial color={HORN_COLOR} roughness={0.5} />
      </mesh>
      <mesh position={[0.2, 1.12, 0]} rotation={[0, 0, -0.35]}>
        <coneGeometry args={[0.07, 0.26, 8]} />
        <meshStandardMaterial color={HORN_COLOR} roughness={0.5} />
      </mesh>

      {/* Glowing eyes on the front face (+z, the facing direction) */}
      <mesh position={[-0.14, 0.74, 0.36]}>
        <sphereGeometry args={[0.075, 8, 8]} />
        <meshStandardMaterial
          color={EYE_COLOR}
          emissive={EYE_COLOR}
          emissiveIntensity={0.9}
          roughness={0.3}
        />
      </mesh>
      <mesh position={[0.14, 0.74, 0.36]}>
        <sphereGeometry args={[0.075, 8, 8]} />
        <meshStandardMaterial
          color={EYE_COLOR}
          emissive={EYE_COLOR}
          emissiveIntensity={0.9}
          roughness={0.3}
        />
      </mesh>
      <mesh position={[-0.14, 0.74, 0.42]}>
        <sphereGeometry args={[0.03, 6, 6]} />
        <meshStandardMaterial color={PUPIL_COLOR} roughness={0.4} />
      </mesh>
      <mesh position={[0.14, 0.74, 0.42]}>
        <sphereGeometry args={[0.03, 6, 6]} />
        <meshStandardMaterial color={PUPIL_COLOR} roughness={0.4} />
      </mesh>
    </group>
  );
}
