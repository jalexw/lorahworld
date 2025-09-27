"use client";

import type { ReactElement } from "react";
import BodyParts from "./CharacterBodyPartEnum";
import useCharacterModelJoints from "@/game/character/hooks/useCharacterModelJoints";
import type { IPlayerModelShape } from "@lorahworld/common/player";

export interface TorsoProps {
  shirtColor: string;
  bodyScale: number;
}

function Torso({ bodyScale, shirtColor }: TorsoProps): ReactElement {
  const jointPositions: IPlayerModelShape = useCharacterModelJoints();

  const torsoBottomPosition = jointPositions.torsoBottom;
  const torsoTopPosition = jointPositions.torsoTop

  const torsoTopRadius: number = 0.6;
  const torsoBottomRadius: number = 0.8;
  const radialSegments: number = 8;
  const torsoLength: number = torsoTopPosition.y - torsoBottomPosition.y;

  const torsoMidpoint = torsoBottomPosition.midpoint(torsoTopPosition);

  return (
    <group name={BodyParts.torso}>
      <mesh position={[torsoMidpoint.x, torsoMidpoint.y, torsoMidpoint.z]} scale={[bodyScale, bodyScale, bodyScale]}>
        <cylinderGeometry
          args={[torsoTopRadius, torsoBottomRadius, torsoLength, radialSegments]}
        />
        <meshStandardMaterial color={shirtColor} />
      </mesh>
    </group>
  )
}

export default Torso;
