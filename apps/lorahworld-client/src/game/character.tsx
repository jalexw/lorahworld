"use client"

import { useRef } from "react"
import { useFrame } from "@react-three/fiber"
import type { Group } from "three"
import type { PlayerAppearanceDefinition } from "@lorahworld/common/player"
import Position from "@/lib/Position"

interface CharacterProps {
  config: PlayerAppearanceDefinition;
  isRotating?: boolean;
  animation: "idle" | "walking" | "jumping";
  useCharacterPosition: () => Position;
}

export function Character({ config, isRotating, animation, useCharacterPosition }: CharacterProps) {
  const headScale: number = config.headScale ?? 1;
  const bodyScale: number = config.bodyScale ?? 1;
  const eyeSize: number = config.eyeSize ?? 1;

  const groupRef = useRef<Group>(null)
  const leftArmRef = useRef<Group>(null)
  const rightArmRef = useRef<Group>(null)
  const leftLegRef = useRef<Group>(null)
  const rightLegRef = useRef<Group>(null)
  const bodyRef = useRef<Group>(null)

  const position = useCharacterPosition();

  useFrame((state, delta) => {
    if (groupRef.current && isRotating) {
      groupRef.current.rotation.y += delta * 0.5
    }

    const time = state.clock.elapsedTime

    if (animation === "walking") {
      // Walking animation - swinging arms and legs
      if (leftArmRef.current) {
        leftArmRef.current.rotation.x = Math.sin(time * 4) * 0.5
      }
      if (rightArmRef.current) {
        rightArmRef.current.rotation.x = -Math.sin(time * 4) * 0.5
      }
      if (leftLegRef.current) {
        leftLegRef.current.rotation.x = -Math.sin(time * 4) * 0.3
      }
      if (rightLegRef.current) {
        rightLegRef.current.rotation.x = Math.sin(time * 4) * 0.3
      }
      if (bodyRef.current) {
        bodyRef.current.position.y = Math.sin(time * 8) * 0.05
      }
    } else if (animation === "jumping") {
      // Jumping animation - arms up, body bouncing
      if (leftArmRef.current) {
        leftArmRef.current.rotation.x = -Math.PI / 3
        leftArmRef.current.rotation.z = Math.PI / 6
      }
      if (rightArmRef.current) {
        rightArmRef.current.rotation.x = -Math.PI / 3
        rightArmRef.current.rotation.z = -Math.PI / 6
      }
      if (bodyRef.current) {
        bodyRef.current.position.y = Math.abs(Math.sin(time * 3)) * 0.3
      }
      if (leftLegRef.current) {
        leftLegRef.current.rotation.x = Math.sin(time * 3) * 0.2
      }
      if (rightLegRef.current) {
        rightLegRef.current.rotation.x = Math.sin(time * 3) * 0.2
      }
    } else {
      // Idle animation - reset to neutral positions with subtle breathing
      if (leftArmRef.current) {
        leftArmRef.current.rotation.x = 0
        leftArmRef.current.rotation.z = 0.3
      }
      if (rightArmRef.current) {
        rightArmRef.current.rotation.x = 0
        rightArmRef.current.rotation.z = -0.3
      }
      if (leftLegRef.current) {
        leftLegRef.current.rotation.x = 0
      }
      if (rightLegRef.current) {
        rightLegRef.current.rotation.x = 0
      }
      if (bodyRef.current) {
        bodyRef.current.position.y = Math.sin(time * 2) * 0.02
      }
    }
  })

  return (
    <group ref={groupRef} position={[position.x, position.y, position.z]}>
      {/* Body */}
      <group ref={bodyRef}>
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
            {/* Spikes */}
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
            {/* Curls */}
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

      {/* Glasses */}
      {/*{config.hasGlasses && (
        <group position={[0, 1.5, 0]} scale={[config.headScale, config.headScale, config.headScale]}>
          <mesh position={[-0.25, 0.1, 0.65]}>
            <torusGeometry args={[0.18, 0.02, 8, 16]} />
            <meshStandardMaterial color="#1f2937" />
          </mesh>
          <mesh position={[0.25, 0.1, 0.65]}>
            <torusGeometry args={[0.18, 0.02, 8, 16]} />
            <meshStandardMaterial color="#1f2937" />
          </mesh>
          <mesh position={[0, 0.1, 0.65]} rotation={[0, 0, Math.PI / 2]}>
            <cylinderGeometry args={[0.01, 0.01, 0.5, 8]} />
            <meshStandardMaterial color="#1f2937" />
          </mesh>
        </group>
      )}*/}

      {/* Left Arm */}
      <group ref={leftArmRef} position={[-0.9, 0.8, 0]}>
        {/* Upper arm */}
        <mesh position={[0, 0.2, 0]} rotation={[0, 0, Math.PI / 2 + 0.3]}>
          <cylinderGeometry args={[0.15, 0.18, 0.5, 8]} />
          <meshStandardMaterial color={config.skinColor} />
        </mesh>
        {/* Elbow */}
        <mesh position={[-0.15, -0.1, 0]}>
          <sphereGeometry args={[0.12, 8, 8]} />
          <meshStandardMaterial color={config.skinColor} />
        </mesh>
        {/* Lower arm */}
        <mesh position={[-0.25, -0.35, 0]} rotation={[0, 0, Math.PI / 2 + 0.2]}>
          <cylinderGeometry args={[0.12, 0.15, 0.4, 8]} />
          <meshStandardMaterial color={config.skinColor} />
        </mesh>
      </group>

      {/* Right Arm */}
      <group ref={rightArmRef} position={[0.9, 0.8, 0]}>
        {/* Upper arm */}
        <mesh position={[0, 0.2, 0]} rotation={[0, 0, -Math.PI / 2 - 0.3]}>
          <cylinderGeometry args={[0.15, 0.18, 0.5, 8]} />
          <meshStandardMaterial color={config.skinColor} />
        </mesh>
        {/* Elbow */}
        <mesh position={[0.15, -0.1, 0]}>
          <sphereGeometry args={[0.12, 8, 8]} />
          <meshStandardMaterial color={config.skinColor} />
        </mesh>
        {/* Lower arm */}
        <mesh position={[0.25, -0.35, 0]} rotation={[0, 0, -Math.PI / 2 - 0.2]}>
          <cylinderGeometry args={[0.12, 0.15, 0.4, 8]} />
          <meshStandardMaterial color={config.skinColor} />
        </mesh>
      </group>

      {/* Left Leg */}
      <group ref={leftLegRef} position={[-0.3, -0.5, 0]}>
        <mesh>
          <cylinderGeometry args={[0.2, 0.25, 1, 8]} />
          <meshStandardMaterial color={config.pantsColor} />
        </mesh>
      </group>

      {/* Right Leg */}
      <group ref={rightLegRef} position={[0.3, -0.5, 0]}>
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
