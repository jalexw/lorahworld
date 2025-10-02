"use client";

import type { ReactElement } from "react";
import BodyParts from "./CharacterBodyPartEnum";
import type { IPlayerModelShape } from "@lorahworld/common/player";
import useCharacterModelJoints from "@/game/character/hooks/useCharacterModelJoints";

import { extend } from "@react-three/fiber";
import {
  CylinderGeometry,
  Mesh,
  MeshStandardMaterial,
  SphereGeometry,
} from "three";

extend({
  CylinderGeometry,
  SphereGeometry,
  Mesh,
  MeshStandardMaterial,
});

export interface LegProps {
  skinColor: string;
  name: typeof BodyParts.armLeft | typeof BodyParts.armRight;
}

function Arm({ skinColor, name }: LegProps): ReactElement {
  const jointPositions: IPlayerModelShape = useCharacterModelJoints();

  if (name !== BodyParts.armLeft && name !== BodyParts.armRight) {
    throw new TypeError(
      "Invalid 'name' property for <Arm /> component of character model!",
    );
  }

  const shoulderPosition =
    name === BodyParts.armLeft
      ? jointPositions.shoulderLeft
      : jointPositions.shoulderRight;
  const elbowPosition =
    name === BodyParts.armRight
      ? jointPositions.elbowLeft
      : jointPositions.elbowRight;
  const handPosition =
    name === BodyParts.armLeft
      ? jointPositions.handLeft
      : jointPositions.handRight;

  const armLength: number = shoulderPosition.distance(elbowPosition);
  const forearmLength: number = elbowPosition.distance(handPosition);

  const upperArmMidpoint = shoulderPosition.midpoint(elbowPosition);
  const forearmMidpoint = elbowPosition.midpoint(handPosition);

  const armCylinderSegments: number = 8;
  const armCylinderRadius: number = 0.12;
  const elbowSphereRadius: number = armCylinderRadius;
  const elbowSphereMeshSegments: number = 6;
  const handSphereMeshSegments: number = 8;
  const handSphereRadius: number = 0.15;

  return (
    <group
      position={[shoulderPosition.x, shoulderPosition.y, shoulderPosition.z]}
      name={name}
    >
      {/** Upper Arm */}
      <mesh
        position={[upperArmMidpoint.x, upperArmMidpoint.y, upperArmMidpoint.z]}
      >
        <cylinderGeometry args={[0.15, 0.18, armLength, armCylinderSegments]} />
        <meshStandardMaterial color={skinColor} />
      </mesh>

      {/** Elbow */}
      <mesh position={[elbowPosition.x, elbowPosition.y, elbowPosition.z]}>
        <sphereGeometry
          args={[
            elbowSphereRadius,
            elbowSphereMeshSegments,
            elbowSphereMeshSegments,
          ]}
        />
        <meshStandardMaterial color={skinColor} />
      </mesh>

      {/** Forearm */}
      <mesh
        position={[forearmMidpoint.x, forearmMidpoint.y, forearmMidpoint.z]}
      >
        <cylinderGeometry
          args={[0.12, 0.15, forearmLength, armCylinderSegments]}
        />
        <meshStandardMaterial color={skinColor} />
      </mesh>

      {/** Hand */}
      <mesh position={[handPosition.x, handPosition.y, handPosition.z]}>
        <sphereGeometry
          args={[
            handSphereRadius,
            handSphereMeshSegments,
            handSphereMeshSegments,
          ]}
        />
        <meshStandardMaterial color={skinColor} />
      </mesh>
    </group>
  );
}

export default Arm;
