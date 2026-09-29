"use client";

import { useRef, type ReactElement } from "react";
import { extend, useFrame } from "@react-three/fiber";
import { Mesh, MeshStandardMaterial, SphereGeometry, type Group } from "three";
import type { MobModelProps } from "./MobModelProps";
import { advanceGaitPhase, gaitAmplitude, horizontalSpeed } from "./animal-gait";
import { getRabbitPalette, type IRabbitPalette } from "./animal-palettes";

extend({ Mesh, MeshStandardMaterial, SphereGeometry });

/** World units covered per hop. */
const HOP_LENGTH = 0.9;
/** Speed at which it hops its full height. */
const FULL_HOP_SPEED = 3;
/** How high a full hop lifts it off the ground. */
const HOP_HEIGHT = 0.16;

/**
 * A rabbit: a round body, a pale muzzle, long upright ears and a cotton
 * tail, in the coat of its variant (brown, grey, black or a red-eyed
 * white; `RABBIT_PALETTES`). It hops along as it moves — the higher the
 * faster — and twitches its ears while it sits. Sits on the ground with
 * its origin at its feet, facing +z (the server's mob position convention).
 */
export default function RabbitModel({
  bodyMaterialRef,
  movementRef,
  variant_id,
}: MobModelProps): ReactElement {
  const palette: IRabbitPalette = getRabbitPalette(variant_id);
  const hopRef = useRef<Group | null>(null);
  const leftEarRef = useRef<Group | null>(null);
  const rightEarRef = useRef<Group | null>(null);
  const hopPhaseRef = useRef<number>(0);
  const twitchOffsetRef = useRef<number>(Math.random() * Math.PI * 2);

  useFrame((state, delta) => {
    const speed: number = horizontalSpeed(movementRef?.current?.velocity);
    const amplitude: number = gaitAmplitude(speed, FULL_HOP_SPEED);
    // Half a cycle per hop: |sin| rises and lands once per half turn
    hopPhaseRef.current = advanceGaitPhase(hopPhaseRef.current, speed, delta, HOP_LENGTH * 2);
    const hop = hopRef.current;
    if (hop) {
      const lift: number = Math.abs(Math.sin(hopPhaseRef.current));
      hop.position.y = lift * HOP_HEIGHT * amplitude;
      // Nose up on the way up, nose down to land
      hop.rotation.x = -Math.cos(hopPhaseRef.current * 2) * 0.12 * amplitude;
    }
    const twitch: number =
      amplitude > 0
        ? -0.35 * amplitude
        : Math.max(0, Math.sin(state.clock.elapsedTime * 3 + twitchOffsetRef.current) - 0.8) * 1.5;
    if (leftEarRef.current) leftEarRef.current.rotation.x = -0.2 + twitch;
    if (rightEarRef.current) rightEarRef.current.rotation.x = -0.2 + twitch * 0.6;
  });

  return (
    <group ref={hopRef}>
      {/* Round body and chest */}
      <mesh position={[0, 0.2, -0.03]} scale={[0.85, 0.82, 1.15]}>
        <sphereGeometry args={[0.19, 14, 10]} />
        <meshStandardMaterial ref={bodyMaterialRef} color={palette.fur} roughness={0.9} />
      </mesh>
      <mesh position={[0, 0.19, 0.11]}>
        <sphereGeometry args={[0.12, 10, 8]} />
        <meshStandardMaterial color={palette.paleFur} roughness={0.9} />
      </mesh>

      {/* Big hind feet and small front paws */}
      <mesh position={[-0.1, 0.035, -0.03]} scale={[0.9, 0.5, 1.9]}>
        <sphereGeometry args={[0.06, 8, 6]} />
        <meshStandardMaterial color={palette.fur} roughness={0.9} />
      </mesh>
      <mesh position={[0.1, 0.035, -0.03]} scale={[0.9, 0.5, 1.9]}>
        <sphereGeometry args={[0.06, 8, 6]} />
        <meshStandardMaterial color={palette.fur} roughness={0.9} />
      </mesh>
      <mesh position={[-0.06, 0.035, 0.16]}>
        <sphereGeometry args={[0.035, 6, 6]} />
        <meshStandardMaterial color={palette.paleFur} roughness={0.9} />
      </mesh>
      <mesh position={[0.06, 0.035, 0.16]}>
        <sphereGeometry args={[0.035, 6, 6]} />
        <meshStandardMaterial color={palette.paleFur} roughness={0.9} />
      </mesh>

      {/* Head, pale muzzle and a pink nose */}
      <mesh position={[0, 0.34, 0.19]} scale={[0.9, 0.9, 1.05]}>
        <sphereGeometry args={[0.11, 12, 10]} />
        <meshStandardMaterial color={palette.fur} roughness={0.9} />
      </mesh>
      <mesh position={[0, 0.31, 0.28]}>
        <sphereGeometry args={[0.05, 8, 6]} />
        <meshStandardMaterial color={palette.paleFur} roughness={0.9} />
      </mesh>
      <mesh position={[0, 0.33, 0.325]}>
        <sphereGeometry args={[0.014, 6, 6]} />
        <meshStandardMaterial color={palette.nose} roughness={0.5} />
      </mesh>
      <mesh position={[-0.07, 0.37, 0.25]}>
        <sphereGeometry args={[0.02, 6, 6]} />
        <meshStandardMaterial color={palette.eye} roughness={0.3} />
      </mesh>
      <mesh position={[0.07, 0.37, 0.25]}>
        <sphereGeometry args={[0.02, 6, 6]} />
        <meshStandardMaterial color={palette.eye} roughness={0.3} />
      </mesh>

      {/* Long ears, pivoting where they meet the head */}
      <group ref={leftEarRef} position={[-0.045, 0.42, 0.16]} rotation={[-0.2, 0, 0.12]}>
        <mesh position={[0, 0.12, 0]} scale={[0.8, 3, 0.45]}>
          <sphereGeometry args={[0.045, 8, 6]} />
          <meshStandardMaterial color={palette.fur} roughness={0.9} />
        </mesh>
      </group>
      <group ref={rightEarRef} position={[0.045, 0.42, 0.16]} rotation={[-0.2, 0, -0.12]}>
        <mesh position={[0, 0.12, 0]} scale={[0.8, 3, 0.45]}>
          <sphereGeometry args={[0.045, 8, 6]} />
          <meshStandardMaterial color={palette.fur} roughness={0.9} />
        </mesh>
      </group>

      {/* Cotton tail */}
      <mesh position={[0, 0.23, -0.24]}>
        <sphereGeometry args={[0.055, 8, 6]} />
        <meshStandardMaterial color={palette.tail} roughness={1} />
      </mesh>
    </group>
  );
}
