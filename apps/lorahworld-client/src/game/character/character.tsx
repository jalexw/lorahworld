"use client"

import { useRef } from "react"
import type { Group } from "three"
import type { PlayerAppearanceDefinition } from "@lorahworld/common/player"
import Position from "@/lib/Position"
import { useCharacterAnimations, type AnimationRefs } from "./useCharacterAnimations"

export interface CharacterProps {
  config: PlayerAppearanceDefinition;
  animation?: string; // Now accepts any string for extensibility
  useCharacterPosition: () => Position;
}

export function Character({ config, animation, useCharacterPosition }: CharacterProps) {
  const headScale: number = config.headScale ?? 1;
  const bodyScale: number = config.bodyScale ?? 1;
  const eyeSize: number = config.eyeSize ?? 1;

  // Create all the refs needed for animation
  const refs: AnimationRefs = {
    groupRef: useRef<Group>(null),
    leftArmRef: useRef<Group>(null),
    rightArmRef: useRef<Group>(null),
    leftLegRef: useRef<Group>(null),
    rightLegRef: useRef<Group>(null),
    bodyRef: useRef<Group>(null)
  }

  const position = useCharacterPosition();

  useCharacterAnimations(refs, animation ?? "idle")

  return (
    <group ref={refs.groupRef} position={[position.x, position.y, position.z]}>
      {/* Body */}
      <group ref={refs.bodyRef}>
        <mesh position={[0, 0.5, 0]} scale={[bodyScale, bodyScale, bodyScale]}>
          <cylinderGeometry args={[0.6, 0.8, 1.2, 8]} />
          <meshStandardMaterial color={config.shirtColor} />
        </mesh>
      </group>

      {/* Head */}
      <mesh position={[0, 1.5, 0]} scale={[headScale, headScale, headScale]}>
        <sphereGeometry args={[0.7, 16, 16]} />
        <meshStandardMaterial color={config.skinColor} />
      </mesh>

      {/* Eyes */}
      <group position={[0, 1.5, 0]} scale={[headScale, headScale, headScale]}>
        {/* Left Eye */}
        <mesh position={[-0.25, 0.1, 0.6]} scale={[eyeSize, eyeSize, eyeSize]}>
          {config.eyeType === "round" && <sphereGeometry args={[0.15, 8, 8]} />}
          {config.eyeType === "oval" && <sphereGeometry args={[0.12, 8, 6]} />}
          {config.eyeType === "star" && <sphereGeometry args={[0.15, 5, 5]} />}
          <meshStandardMaterial color={config.eyeColor} />
        </mesh>

        {/* Right Eye */}
        <mesh position={[0.25, 0.1, 0.6]} scale={[eyeSize, eyeSize, eyeSize]}>
          {config.eyeType === "round" && <sphereGeometry args={[0.15, 8, 8]} />}
          {config.eyeType === "oval" && <sphereGeometry args={[0.12, 8, 6]} />}
          {config.eyeType === "star" && <sphereGeometry args={[0.15, 5, 5]} />}
          <meshStandardMaterial color={config.eyeColor} />
        </mesh>

        {/* Eye pupils */}
        <mesh position={[-0.25, 0.1, 0.65]}>
          <sphereGeometry args={[0.08, 8, 8]} />
          <meshStandardMaterial color="#000000" />
        </mesh>
        <mesh position={[0.25, 0.1, 0.65]}>
          <sphereGeometry args={[0.08, 8, 8]} />
          <meshStandardMaterial color="#000000" />
        </mesh>
      </group>

      {/* Hair */}
      <group position={[0, 1.5, 0]} scale={[headScale, headScale, headScale]}>
        {config.hairStyle === "short" && (
          <mesh position={[0, 0.3, 0]}>
            <sphereGeometry args={[0.75, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2]} />
            <meshStandardMaterial color={config.hairColor} />
          </mesh>
        )}

        {config.hairStyle === "long" && (
          <>
            <mesh position={[0, 0.3, 0]}>
              <sphereGeometry args={[0.75, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2]} />
              <meshStandardMaterial color={config.hairColor} />
            </mesh>
            <mesh position={[-0.6, -0.2, 0]}>
              <cylinderGeometry args={[0.15, 0.2, 1, 8]} />
              <meshStandardMaterial color={config.hairColor} />
            </mesh>
            <mesh position={[0.6, -0.2, 0]}>
              <cylinderGeometry args={[0.15, 0.2, 1, 8]} />
              <meshStandardMaterial color={config.hairColor} />
            </mesh>
          </>
        )}

        {config.hairStyle === "spiky" && (
          <>
            <mesh position={[0, 0.3, 0]}>
              <sphereGeometry args={[0.75, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2]} />
              <meshStandardMaterial color={config.hairColor} />
            </mesh>
            <mesh position={[0, 0.8, 0]}>
              <coneGeometry args={[0.1, 0.4, 6]} />
              <meshStandardMaterial color={config.hairColor} />
            </mesh>
            <mesh position={[-0.3, 0.7, 0.3]}>
              <coneGeometry args={[0.08, 0.3, 6]} />
              <meshStandardMaterial color={config.hairColor} />
            </mesh>
            <mesh position={[0.3, 0.7, 0.3]}>
              <coneGeometry args={[0.08, 0.3, 6]} />
              <meshStandardMaterial color={config.hairColor} />
            </mesh>
          </>
        )}

        {config.hairStyle === "curly" && (
          <>
            <mesh position={[0, 0.3, 0]}>
              <sphereGeometry args={[0.75, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2]} />
              <meshStandardMaterial color={config.hairColor} />
            </mesh>
            <mesh position={[-0.4, 0.5, 0.4]}>
              <sphereGeometry args={[0.15, 8, 8]} />
              <meshStandardMaterial color={config.hairColor} />
            </mesh>
            <mesh position={[0.4, 0.5, 0.4]}>
              <sphereGeometry args={[0.15, 8, 8]} />
              <meshStandardMaterial color={config.hairColor} />
            </mesh>
            <mesh position={[0, 0.6, 0.5]}>
              <sphereGeometry args={[0.12, 8, 8]} />
              <meshStandardMaterial color={config.hairColor} />
            </mesh>
          </>
        )}
      </group>

      {/* Left Arm */}
      <group ref={refs.leftArmRef} position={[-0.9, 0.8, 0]}>
        <mesh position={[0, 0.2, 0]} rotation={[0, 0, Math.PI / 2 + 0.3]}>
          <cylinderGeometry args={[0.15, 0.18, 0.5, 8]} />
          <meshStandardMaterial color={config.skinColor} />
        </mesh>
        <mesh position={[-0.15, -0.1, 0]}>
          <sphereGeometry args={[0.12, 8, 8]} />
          <meshStandardMaterial color={config.skinColor} />
        </mesh>
        <mesh position={[-0.25, -0.35, 0]} rotation={[0, 0, Math.PI / 2 + 0.2]}>
          <cylinderGeometry args={[0.12, 0.15, 0.4, 8]} />
          <meshStandardMaterial color={config.skinColor} />
        </mesh>
      </group>

      {/* Right Arm */}
      <group ref={refs.rightArmRef} position={[0.9, 0.8, 0]}>
        <mesh position={[0, 0.2, 0]} rotation={[0, 0, -Math.PI / 2 - 0.3]}>
          <cylinderGeometry args={[0.15, 0.18, 0.5, 8]} />
          <meshStandardMaterial color={config.skinColor} />
        </mesh>
        <mesh position={[0.15, -0.1, 0]}>
          <sphereGeometry args={[0.12, 8, 8]} />
          <meshStandardMaterial color={config.skinColor} />
        </mesh>
        <mesh position={[0.25, -0.35, 0]} rotation={[0, 0, -Math.PI / 2 - 0.2]}>
          <cylinderGeometry args={[0.12, 0.15, 0.4, 8]} />
          <meshStandardMaterial color={config.skinColor} />
        </mesh>
      </group>

      {/* Left Leg */}
      <group ref={refs.leftLegRef} position={[-0.3, -0.5, 0]}>
        <mesh>
          <cylinderGeometry args={[0.2, 0.25, 1, 8]} />
          <meshStandardMaterial color={config.pantsColor} />
        </mesh>
      </group>

      {/* Right Leg */}
      <group ref={refs.rightLegRef} position={[0.3, -0.5, 0]}>
        <mesh>
          <cylinderGeometry args={[0.2, 0.25, 1, 8]} />
          <meshStandardMaterial color={config.pantsColor} />
        </mesh>
      </group>

      {/* Shoes */}
      <mesh position={[-0.3, -1.1, 0.1]}>
        <boxGeometry args={[0.4, 0.2, 0.6]} />
        <meshStandardMaterial color={config.shoeColor} />
      </mesh>
      <mesh position={[0.3, -1.1, 0.1]}>
        <boxGeometry args={[0.4, 0.2, 0.6]} />
        <meshStandardMaterial color={config.shoeColor} />
      </mesh>
    </group>
  )
}

export default Character;
