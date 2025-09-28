"use client";

import type { IPlayerModelShape, PlayerAppearanceDefinition } from "@lorahworld/common/player";
import type { ReactElement } from "react";
import BodyParts from './CharacterBodyPartEnum';
import useCharacterModelJoints from "@/game/character/hooks/useCharacterModelJoints";

export interface HairProps {
  hairStyle: PlayerAppearanceDefinition['hairStyle'];
  headScale: number;
  hairColor: string;
}

function Hair({ hairStyle, headScale, hairColor }: HairProps): ReactElement {
  const jointPositions: IPlayerModelShape = useCharacterModelJoints();

  const headPosition = jointPositions.head;

  return (
    <group position={[headPosition.x, headPosition.y, headPosition.z]} scale={[headScale, headScale, headScale]} name={BodyParts.hair}>
      {hairStyle === "short" && (
        <mesh position={[0, 0.3, 0]}>
          <sphereGeometry args={[0.75, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2]} />
          <meshStandardMaterial color={hairColor} />
        </mesh>
      )}

      {hairStyle === "long" && (
        <>
          <mesh position={[0, 0.3, 0]}>
            <sphereGeometry args={[0.75, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2]} />
            <meshStandardMaterial color={hairColor} />
          </mesh>
          <mesh position={[-0.6, -0.2, 0]}>
            <cylinderGeometry args={[0.15, 0.2, 1, 8]} />
            <meshStandardMaterial color={hairColor} />
          </mesh>
          <mesh position={[0.6, -0.2, 0]}>
            <cylinderGeometry args={[0.15, 0.2, 1, 8]} />
            <meshStandardMaterial color={hairColor} />
          </mesh>
        </>
      )}

      {hairStyle === "spiky" && (
        <>
          <mesh position={[0, 0.3, 0]}>
            <sphereGeometry args={[0.75, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2]} />
            <meshStandardMaterial color={hairColor} />
          </mesh>
          <mesh position={[0, 0.8, 0]}>
            <coneGeometry args={[0.1, 0.4, 6]} />
            <meshStandardMaterial color={hairColor} />
          </mesh>
          <mesh position={[-0.3, 0.7, 0.3]}>
            <coneGeometry args={[0.08, 0.3, 6]} />
            <meshStandardMaterial color={hairColor} />
          </mesh>
          <mesh position={[0.3, 0.7, 0.3]}>
            <coneGeometry args={[0.08, 0.3, 6]} />
            <meshStandardMaterial color={hairColor} />
          </mesh>
        </>
      )}

      {hairStyle === "curly" && (
        <>
          <mesh position={[0, 0.3, 0]}>
            <sphereGeometry args={[0.75, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2]} />
            <meshStandardMaterial color={hairColor} />
          </mesh>
          <mesh position={[-0.4, 0.5, 0.4]}>
            <sphereGeometry args={[0.15, 8, 8]} />
            <meshStandardMaterial color={hairColor} />
          </mesh>
          <mesh position={[0.4, 0.5, 0.4]}>
            <sphereGeometry args={[0.15, 8, 8]} />
            <meshStandardMaterial color={hairColor} />
          </mesh>
          <mesh position={[0, 0.6, 0.5]}>
            <sphereGeometry args={[0.12, 8, 8]} />
            <meshStandardMaterial color={hairColor} />
          </mesh>
        </>
      )}
    </group>
  )
}

export default Hair;
