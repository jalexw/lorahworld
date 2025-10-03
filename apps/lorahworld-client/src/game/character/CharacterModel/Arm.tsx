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
  Vector3,
  Euler,
  Quaternion,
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

// Helper function to calculate rotation to align cylinder with direction vector
function calculateCylinderRotation(from: Vector3, to: Vector3): Euler {
  const direction = new Vector3().subVectors(to, from).normalize();

  // Default cylinder orientation is along Y axis (0, 1, 0)
  const defaultUp = new Vector3(0, 1, 0);

  // Calculate rotation quaternion to align default orientation with direction
  const quaternion = new Quaternion().setFromUnitVectors(defaultUp, direction);

  // Convert quaternion to euler angles
  return new Euler().setFromQuaternion(quaternion);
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

  // FIX: Correct the elbow position mapping (was swapped)
  const elbowPosition =
    name === BodyParts.armLeft
      ? jointPositions.elbowLeft
      : jointPositions.elbowRight;

  const handPosition =
    name === BodyParts.armLeft
      ? jointPositions.handLeft
      : jointPositions.handRight;

  // Convert positions to Three.js Vector3 objects
  const shoulderVec3 = new Vector3(
    shoulderPosition.x,
    shoulderPosition.y,
    shoulderPosition.z,
  );
  const elbowVec3 = new Vector3(
    elbowPosition.x,
    elbowPosition.y,
    elbowPosition.z,
  );
  const handVec3 = new Vector3(handPosition.x, handPosition.y, handPosition.z);

  const armLength: number = shoulderVec3.distanceTo(elbowVec3);
  const forearmLength: number = elbowVec3.distanceTo(handVec3);

  // Calculate midpoints for cylinder positioning (relative to shoulder)
  const upperArmMidpoint = new Vector3()
    .addVectors(shoulderVec3, elbowVec3)
    .multiplyScalar(0.5);
  const forearmMidpoint = new Vector3()
    .addVectors(elbowVec3, handVec3)
    .multiplyScalar(0.5);

  // Calculate rotations to align cylinders with arm segments
  const upperArmRotation = calculateCylinderRotation(shoulderVec3, elbowVec3);
  const forearmRotation = calculateCylinderRotation(elbowVec3, handVec3);

  // Convert to relative positions within the shoulder-positioned group
  const relativeElbow = new Vector3().subVectors(elbowVec3, shoulderVec3);
  const relativeHand = new Vector3().subVectors(handVec3, shoulderVec3);
  const relativeUpperArmMid = new Vector3().subVectors(
    upperArmMidpoint,
    shoulderVec3,
  );
  const relativeForearmMid = new Vector3().subVectors(
    forearmMidpoint,
    shoulderVec3,
  );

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
        position={[
          relativeUpperArmMid.x,
          relativeUpperArmMid.y,
          relativeUpperArmMid.z,
        ]}
        rotation={[upperArmRotation.x, upperArmRotation.y, upperArmRotation.z]}
      >
        <cylinderGeometry args={[0.15, 0.18, armLength, armCylinderSegments]} />
        <meshStandardMaterial color={skinColor} />
      </mesh>

      {/** Elbow */}
      <mesh position={[relativeElbow.x, relativeElbow.y, relativeElbow.z]}>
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
        position={[
          relativeForearmMid.x,
          relativeForearmMid.y,
          relativeForearmMid.z,
        ]}
        rotation={[forearmRotation.x, forearmRotation.y, forearmRotation.z]}
      >
        <cylinderGeometry
          args={[0.12, 0.15, forearmLength, armCylinderSegments]}
        />
        <meshStandardMaterial color={skinColor} />
      </mesh>

      {/** Hand */}
      <mesh position={[relativeHand.x, relativeHand.y, relativeHand.z]}>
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
