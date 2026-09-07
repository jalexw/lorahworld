"use client";

import type { ReactElement } from "react";
import BodyParts from "./CharacterBodyPartEnum";
import type { EyeType, HairStyle, IPlayerModelShape } from "@lorahworld/common/player";
import useCharacterModelJoints from "@/game/character/hooks/useCharacterModelJoints";
import { extend } from "@react-three/fiber";
import { MeshStandardMaterial, SphereGeometry } from "three";
import Hair from "./Hair";
import Eyes from "./Eyes";
import Glasses from "./Glasses";

extend({
  MeshStandardMaterial,
  SphereGeometry
})

export interface HeadProps {
  headScale: number;
  skinColor: string;
  eyeSize: number;
  eyeColor: string;
  eyeType: EyeType;
  hasGlasses: boolean;
  hairStyle: HairStyle;
  hairColor: string;
}

/**
 * Head, eyes, glasses, and hair, parented inside the animated `torso` group.
 *
 * The outer group is an unanimated "socket" placed at the head joint (relative
 * to the torso bottom); the named `head` group inside rests at the origin so
 * animation rotation tracks nod/turn the head around its joint — and the head
 * follows torso bobs and leans automatically.
 */
function Head({
  headScale,
  skinColor,
  eyeSize,
  eyeColor,
  eyeType,
  hasGlasses,
  hairStyle,
  hairColor,
}: HeadProps): ReactElement {
  const jointPositions: IPlayerModelShape = useCharacterModelJoints();

  const headPosition = jointPositions.head;
  const torsoOrigin = jointPositions.torsoBottom;
  const socketOffset = {
    x: headPosition.x - torsoOrigin.x,
    y: headPosition.y - torsoOrigin.y,
    z: headPosition.z - torsoOrigin.z,
  };

  return (
    <group position={[socketOffset.x, socketOffset.y, socketOffset.z]}>
      <group name={BodyParts.head}>
        <group scale={[headScale, headScale, headScale]}>
          {/** Head */}
          <mesh>
            <sphereGeometry args={[0.7, 16, 16]} />
            <meshStandardMaterial color={skinColor} />
          </mesh>

          <Eyes
            eyeType={eyeType}
            eyeColor={eyeColor}
            eyeSize={eyeSize}
            skinColor={skinColor}
          />

          {hasGlasses && <Glasses eyeType={eyeType} eyeSize={eyeSize} />}

          <Hair
            hairStyle={hairStyle}
            hairColor={hairColor}
          />
        </group>
      </group>
    </group>
  )
}

export default Head;
