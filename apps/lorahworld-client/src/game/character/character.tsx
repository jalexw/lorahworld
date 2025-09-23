"use client"

import { RefObject, useRef } from "react"
import type { Group } from "three"
import type { HairStyle, PlayerAppearanceDefinition } from "@lorahworld/common/player"
import Position from "@/lib/Position"
import { useCharacterAnimations } from "./useCharacterAnimations"
import BodyParts from './CharacterBodyPartEnum';
import DefaultCharacterAppearance from "@/lib/DefaultCharacterAppearance"
import Hair from './hair';
import useDebug from "@/hooks/useDebug"

export interface CharacterProps {
  config: PlayerAppearanceDefinition;
  animation?: string; // Now accepts any string for extensibility
  useCharacterPosition: () => Position;
}

export function Character({ config, animation, useCharacterPosition }: CharacterProps) {
  const debug: boolean = useDebug();

  if (debug) {
    console.log("[Character] render(", config, ")")
  }

  // Character sizes
  const headScale: number = config.headScale ?? 1;
  const bodyScale: number = config.bodyScale ?? 1;
  const eyeSize: number = config.eyeSize ?? 1;

  // Hair styles
  const hairStyle: HairStyle = config.hairStyle ?? DefaultCharacterAppearance.hairStyle;
  const hairColor: string = config.hairColor ?? DefaultCharacterAppearance.hairColor;

  // Create all the refs needed for animation
  const characterRef = useRef<Group>(null)

  const position = useCharacterPosition();

  return (
    <group ref={characterRef} position={[position.x, position.y, position.z]}>
      {/* Torso */}
      <group name={BodyParts.torso}>
        <mesh position={[0, 0.5, 0]} scale={[bodyScale, bodyScale, bodyScale]}>
          <cylinderGeometry args={[0.6, 0.8, 1.2, 8]} />
          <meshStandardMaterial color={config.shirtColor} />
        </mesh>
      </group>

      {/* Head */}
      <mesh position={[0, 1.5, 0]} scale={[headScale, headScale, headScale]} name={BodyParts.head}>
        <sphereGeometry args={[0.7, 16, 16]} />
        <meshStandardMaterial color={config.skinColor} />
      </mesh>

      {/* Eyes */}
      <group position={[0, 1.5, 0]} scale={[headScale, headScale, headScale]} name={BodyParts.eyes}>
        {/* Left Eye */}
        <mesh position={[-0.25, 0.1, 0.6]} scale={[eyeSize, eyeSize, eyeSize]} name={BodyParts.eyeLeft}>
          {config.eyeType === "round" && <sphereGeometry args={[0.15, 8, 8]} />}
          {config.eyeType === "oval" && <sphereGeometry args={[0.12, 8, 6]} />}
          {config.eyeType === "star" && <sphereGeometry args={[0.15, 5, 5]} />}
          <meshStandardMaterial color={config.eyeColor} />
        </mesh>

        {/* Right Eye */}
        <mesh position={[0.25, 0.1, 0.6]} scale={[eyeSize, eyeSize, eyeSize]} name={BodyParts.eyeRight}>
          {config.eyeType === "round" && <sphereGeometry args={[0.15, 8, 8]} />}
          {config.eyeType === "oval" && <sphereGeometry args={[0.12, 8, 6]} />}
          {config.eyeType === "star" && <sphereGeometry args={[0.15, 5, 5]} />}
          <meshStandardMaterial color={config.eyeColor} />
        </mesh>

        {/* Eye pupils */}
        <mesh position={[-0.25, 0.1, 0.65]} name={BodyParts.eyePupilLeft}>
          <sphereGeometry args={[0.08, 8, 8]} />
          <meshStandardMaterial color="#000000" />
        </mesh>
        <mesh position={[0.25, 0.1, 0.65]} name={BodyParts.eyePupilRight}>
          <sphereGeometry args={[0.08, 8, 8]} />
          <meshStandardMaterial color="#000000" />
        </mesh>
      </group>

      {/* Hair */}
      <Hair
        hairStyle={hairStyle}
        hairColor={hairColor}
        headScale={headScale}
      />

      {/* Left Arm */}
      <group position={[-0.9, 0.8, 0]}>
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
      <group position={[0.9, 0.8, 0]}>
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
      <group position={[-0.3, -0.5, 0]}>
        <mesh>
          <cylinderGeometry args={[0.2, 0.25, 1, 8]} />
          <meshStandardMaterial color={config.pantsColor} />
        </mesh>
      </group>

      {/* Right Leg */}
      <group position={[0.3, -0.5, 0]}>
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
