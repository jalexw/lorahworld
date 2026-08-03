"use client";

import type { ReactElement } from "react";
import BodyParts from "./CharacterBodyPartEnum";
import type { IPlayerModelShape } from "@lorahworld/common/player";
import useCharacterModelJoints from "@/game/character/hooks/useCharacterModelJoints";
import { extend } from "@react-three/fiber";
import {
  BoxGeometry,
  Mesh,
  MeshStandardMaterial,
  SphereGeometry,
} from "three";

extend({
  BoxGeometry,
  SphereGeometry,
  MeshStandardMaterial,
  Mesh,
});

export interface ShoeProps {
  shoeColor: string;
  name: typeof BodyParts.footLeft | typeof BodyParts.footRight;
}

const shoeLength: number = 0.5;
const shoeWidth: number = 0.38;

/**
 * Shoe meshes, positioned relative to the knee joint (the origin of the
 * `lowerLeg` group this component is rendered inside) so the foot follows
 * knee bends.
 */
function Shoe({ shoeColor, name }: ShoeProps): ReactElement {
  const jointPositions: IPlayerModelShape = useCharacterModelJoints();

  if (name !== BodyParts.footLeft && name !== BodyParts.footRight) {
    throw new TypeError(
      "Invalid 'name' property for <Shoe /> component of character model!",
    );
  }

  const isLeft: boolean = name === BodyParts.footLeft;
  const footPosition = isLeft
    ? jointPositions.footLeft
    : jointPositions.footRight;
  const anklePosition = isLeft
    ? jointPositions.ankleLeft
    : jointPositions.ankleRight;
  const kneePosition = isLeft
    ? jointPositions.kneeLeft
    : jointPositions.kneeRight;

  // Shoe height is the distance from the sole (foot joint) to the ankle
  const shoeHeight: number = anklePosition.y - footPosition.y;
  // Vertical center of the shoe, relative to the knee joint
  const shoeCenterY: number =
    (footPosition.y + anklePosition.y) / 2 - kneePosition.y;

  return (
    <group name={name} position={[0, shoeCenterY, 0.08]}>
      <mesh>
        <boxGeometry args={[shoeWidth, shoeHeight, shoeLength]} />
        <meshStandardMaterial color={shoeColor} />
      </mesh>

      {/* Rounded toe cap */}
      <mesh
        position={[0, 0, shoeLength / 2]}
        scale={[1, shoeHeight / shoeWidth, 0.6]}
      >
        <sphereGeometry args={[shoeWidth / 2, 12, 8]} />
        <meshStandardMaterial color={shoeColor} />
      </mesh>
    </group>
  );
}

export default Shoe;
