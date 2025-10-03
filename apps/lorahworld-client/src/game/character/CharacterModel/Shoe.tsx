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

function Shoe({ shoeColor, name }: ShoeProps): ReactElement {
  const jointPositions: IPlayerModelShape = useCharacterModelJoints();

  if (name !== BodyParts.footLeft && name !== BodyParts.footRight) {
    throw new TypeError(
      "Invalid 'name' property for <Shoe /> component of character model!",
    );
  }

  const position =
    name === "footLeft" ? jointPositions.footLeft : jointPositions.footRight;

  return (
    <mesh
      position={[position.x, position.y - 0.1, position.z + 0.1]}
      name={name}
    >
      <boxGeometry args={[0.4, 0.2, 0.6]} />
      <meshStandardMaterial color={shoeColor} />
    </mesh>
  );
}

export default Shoe;
