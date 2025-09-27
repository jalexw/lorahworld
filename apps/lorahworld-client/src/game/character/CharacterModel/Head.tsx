"use client";

import type { ReactElement } from "react";
import BodyParts from "./CharacterBodyPartEnum";
import { IPlayerModelShape } from "@lorahworld/common/player";
import useCharacterModelJoints from "@/game/character/hooks/useCharacterModelJoints";

export interface HeadProps {
  headScale: number;
  skinColor: string;
}

function Head({ headScale, skinColor }: HeadProps): ReactElement {
  const jointPositions: IPlayerModelShape = useCharacterModelJoints();

  const headPosition = jointPositions.head;

  return (
    <mesh
      position={[headPosition.x, headPosition.y, headPosition.z]}
      scale={[headScale, headScale, headScale]}
      name={BodyParts.head}
    >
      <sphereGeometry args={[0.7, 16, 16]} />
      <meshStandardMaterial color={skinColor} />
    </mesh>
  )
}

export default Head;
