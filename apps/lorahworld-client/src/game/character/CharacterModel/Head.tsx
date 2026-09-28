"use client";

import type { ReactElement, ReactNode, RefObject } from "react";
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
  /**
   * The head sphere's material, exposed so whoever wears this rig as a mob
   * can flash it when the mob takes damage.
   */
  headMaterialRef?: RefObject<MeshStandardMaterial | null>;
  /**
   * Extra nodes worn on the head (a mob's horns, say), authored in head
   * space like the hair: the head is a sphere of radius 0.7 at the origin
   * and +z is the face. They scale with `headScale` and follow head nods.
   */
  accessory?: ReactNode;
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
  headMaterialRef,
  accessory,
}: HeadProps): ReactElement {
  const jointPositions: IPlayerModelShape = useCharacterModelJoints();
  // The rig style's own head size (a chibi build's big head) multiplies the
  // appearance's head scale; everything in head space — the sphere, eyes,
  // hair, hats — scales together, so styles authored for the classic head
  // keep fitting
  const rigHead = jointPositions.rig.head;
  const totalHeadScale: number = rigHead.scale * headScale;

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
        <group scale={[totalHeadScale, totalHeadScale, totalHeadScale]}>
          {/** Head */}
          <mesh>
            <sphereGeometry args={[rigHead.radius, 16, 16]} />
            <meshStandardMaterial ref={headMaterialRef} color={skinColor} />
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

          {accessory}
        </group>
      </group>
    </group>
  )
}

export default Head;
