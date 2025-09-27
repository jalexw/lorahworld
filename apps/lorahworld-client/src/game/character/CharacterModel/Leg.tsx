"use client";

import type { ReactElement } from "react";
import BodyParts from "./CharacterBodyPartEnum";
import { IPlayerModelShape } from "@lorahworld/common/player";
import useCharacterModelJoints from "@/game/character/hooks/useCharacterModelJoints";

import { extend } from "@react-three/fiber";
import { CylinderGeometry, Mesh, MeshStandardMaterial } from "three";

extend({
  CylinderGeometry,
  Mesh,
  MeshStandardMaterial
})

export interface LegProps {
  pantsColor: string;
  name: typeof BodyParts.legLeft | typeof BodyParts.legRight
}

function Leg({ pantsColor, name }: LegProps): ReactElement {
  const jointPositions: IPlayerModelShape = useCharacterModelJoints();

  if (name !== BodyParts.legLeft && name !== BodyParts.legRight) {
    throw new TypeError("Invalid 'name' property for <Leg /> component of character model!")
  }

  const anklePosition = name === BodyParts.legLeft ? jointPositions.footLeft : jointPositions.footRight;
  const kneePosition = name === BodyParts.legLeft ? jointPositions.kneeLeft : jointPositions.kneeRight;
  const hipPosition = name === BodyParts.legLeft ? jointPositions.hipLeft : jointPositions.hipRight;

  const shinMidpoint = anklePosition.midpoint(kneePosition);
  const thighMidpoint = kneePosition.midpoint(hipPosition);
  const shinLength: number = anklePosition.distance(kneePosition);
  const thighLength: number = kneePosition.distance(hipPosition);

  const radialSegments: number = 8;

  const { x, y, z } = anklePosition;

  return (
    <group position={[x, y, z]} name={name}>
      <mesh position={[thighMidpoint.x, thighMidpoint.y, thighMidpoint.z]}>
        <cylinderGeometry args={[0.2, 0.2, thighLength, radialSegments]} />
        <meshStandardMaterial color={pantsColor} />
      </mesh>
      <mesh position={[shinMidpoint.x, shinMidpoint.y, shinMidpoint.z]}>
        <cylinderGeometry args={[0.2, 0.25, shinLength, radialSegments]} />
        <meshStandardMaterial color={pantsColor} />
      </mesh>
    </group>
  )
}

export default Leg;
