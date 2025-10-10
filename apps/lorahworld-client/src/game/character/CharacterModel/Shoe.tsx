"use client";

import type { ReactElement } from "react";
import BodyParts from "./CharacterBodyPartEnum";
import type { IPlayerModelShape } from "@lorahworld/common/player";
import useCharacterModelJoints from "@/game/character/hooks/useCharacterModelJoints";
import { extend } from "@react-three/fiber";
import { BoxGeometry, Mesh, MeshStandardMaterial } from "three";

extend({
  BoxGeometry,
  MeshStandardMaterial,
  Mesh,
});

export interface ShoeProps {
  shoeColor: string;
  name: typeof BodyParts.footLeft | typeof BodyParts.footRight;
}

const shoeLength: number = 0.6;
const shoeWidth: number = 0.4;

function Shoe({ shoeColor, name }: ShoeProps): ReactElement {
  const jointPositions: IPlayerModelShape = useCharacterModelJoints();

  if (name !== BodyParts.footLeft && name !== BodyParts.footRight) {
    throw new TypeError(
      "Invalid 'name' property for <Shoe /> component of character model!",
    );
  }

  const footPosition = name === BodyParts.footLeft ? jointPositions.footLeft : jointPositions.footRight;
  const anklePosition = name === BodyParts.footLeft ? jointPositions.ankleLeft : jointPositions.ankleRight;
  // Shoe height is the distance from the foot to the ankle
  const shoeHeight: number = anklePosition.y - footPosition.y;

  return (
    <mesh
      position={[0, 0.0, 0.1]}
      name={name}
    >
      <boxGeometry args={[shoeWidth, shoeHeight, shoeLength]} />
      <meshStandardMaterial color={shoeColor} />
    </mesh>
  );
}

export default Shoe;
