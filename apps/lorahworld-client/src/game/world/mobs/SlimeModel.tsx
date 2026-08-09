"use client";

import { useRef, type ReactElement, type RefObject } from "react";
import { extend, useFrame } from "@react-three/fiber";
import {
  Mesh,
  MeshStandardMaterial,
  SphereGeometry,
  type Group,
} from "three";

extend({ Mesh, MeshStandardMaterial, SphereGeometry });

const SLIME_COLOR = "#3fae4a";
const SLIME_SHADE_COLOR = "#2c8236";
const EYE_COLOR = "#101010";

export interface MobModelProps {
  /**
   * The body's material, exposed so the mob renderer can tint it red while
   * the mob flashes from taking damage.
   */
  bodyMaterialRef: RefObject<MeshStandardMaterial | null>;
}

/**
 * A green slime: a squashed jelly dome with two beady eyes, idly wobbling.
 * Sits on the ground with its origin at the base (matching the server's mob
 * position convention).
 */
export default function SlimeModel({
  bodyMaterialRef,
}: MobModelProps): ReactElement {
  const wobbleRef = useRef<Group | null>(null);
  // Desynchronize wobble between slimes
  const phaseRef = useRef<number>(Math.random() * Math.PI * 2);

  useFrame((state) => {
    const wobble = wobbleRef.current;
    if (!wobble) return;
    const t: number = state.clock.elapsedTime * 2.6 + phaseRef.current;
    const squash: number = 1 + Math.sin(t) * 0.06;
    wobble.scale.set(1 / squash, squash, 1 / squash);
  });

  return (
    <group ref={wobbleRef}>
      {/* Jelly body: a sphere squashed into a dome, base at the origin */}
      <mesh position={[0, 0.42, 0]} scale={[1, 0.72, 1]}>
        <sphereGeometry args={[0.62, 16, 12]} />
        <meshStandardMaterial
          ref={bodyMaterialRef}
          color={SLIME_COLOR}
          roughness={0.35}
          transparent
          opacity={0.92}
        />
      </mesh>
      {/* A denser core, faintly visible through the jelly */}
      <mesh position={[0, 0.36, 0]} scale={[1, 0.7, 1]}>
        <sphereGeometry args={[0.32, 12, 10]} />
        <meshStandardMaterial color={SLIME_SHADE_COLOR} roughness={0.5} />
      </mesh>
      {/* Eyes on the front face (+z, the facing direction) */}
      <mesh position={[-0.18, 0.5, 0.5]}>
        <sphereGeometry args={[0.07, 8, 8]} />
        <meshStandardMaterial color={EYE_COLOR} roughness={0.4} />
      </mesh>
      <mesh position={[0.18, 0.5, 0.5]}>
        <sphereGeometry args={[0.07, 8, 8]} />
        <meshStandardMaterial color={EYE_COLOR} roughness={0.4} />
      </mesh>
    </group>
  );
}
