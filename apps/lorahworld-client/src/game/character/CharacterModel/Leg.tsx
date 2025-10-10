"use client";

import type { ReactElement } from "react";
import BodyParts from "./CharacterBodyPartEnum";
import { IPlayerModelShape } from "@lorahworld/common/player";
import useCharacterModelJoints from "@/game/character/hooks/useCharacterModelJoints";

import { extend } from "@react-three/fiber";
import {
  CylinderGeometry,
  Mesh,
  MeshStandardMaterial,
  Vector3,
  Euler,
  Quaternion,
} from "three";
import Shoe from "./Shoe";

extend({
  CylinderGeometry,
  Mesh,
  MeshStandardMaterial,
});

export interface LegProps {
  pantsColor: string;
  shoeColor: string;
  name: typeof BodyParts.legLeft | typeof BodyParts.legRight;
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

function Leg({ pantsColor, shoeColor, name }: LegProps): ReactElement {
  const jointPositions: IPlayerModelShape = useCharacterModelJoints();

  if (name !== BodyParts.legLeft && name !== BodyParts.legRight) {
    throw new TypeError(
      "Invalid 'name' property for <Leg /> component of character model!",
    );
  }

  // bottom of foot
  const footPosition =
    name === BodyParts.legLeft
      ? jointPositions.footLeft
      : jointPositions.footRight;
  // top of foot / bottom of shin
  const anklePosition = name === BodyParts.legLeft ? jointPositions.ankleLeft : jointPositions.ankleRight;
  // middle of leg
  const kneePosition =
    name === BodyParts.legLeft
      ? jointPositions.kneeLeft
      : jointPositions.kneeRight;
  const hipPosition =
    name === BodyParts.legLeft
      ? jointPositions.hipLeft
      : jointPositions.hipRight;

  // Convert positions to Three.js Vector3 objects
  const footVec3 = new Vector3(footPosition.x, footPosition.y, footPosition.z);
  const ankleVec3 = new Vector3(anklePosition.x, anklePosition.y, anklePosition.z);
  const kneeVec3 = new Vector3(kneePosition.x, kneePosition.y, kneePosition.z);
  const hipVec3 = new Vector3(hipPosition.x, hipPosition.y, hipPosition.z);

  // Calculate midpoints for cylinder positioning
  const shinMidpoint = new Vector3()
    .addVectors(ankleVec3, kneeVec3)
    .multiplyScalar(0.5);
  const thighMidpoint = new Vector3()
    .addVectors(kneeVec3, hipVec3)
    .multiplyScalar(0.5);

  const shinLength: number = footVec3.distanceTo(kneeVec3);
  const thighLength: number = kneeVec3.distanceTo(hipVec3);

  // Calculate rotations to align cylinders with leg segments
  const shinRotation = calculateCylinderRotation(footVec3, kneeVec3);
  const thighRotation = calculateCylinderRotation(kneeVec3, hipVec3);

  // Convert to relative positions within the foot-positioned group
  const relativeKnee = new Vector3().subVectors(kneeVec3, footVec3);
  const relativeShinMid = new Vector3().subVectors(shinMidpoint, footVec3);
  const relativeThighMid = new Vector3().subVectors(thighMidpoint, footVec3);

  const radialSegments: number = 8;

  return (
    <group
      position={[footPosition.x, footPosition.y, footPosition.z]}
      name={name satisfies 'legLeft' | 'legRight'}
    >
      {/** Thigh / Upper Leg */}
      <mesh
        position={[relativeThighMid.x, relativeThighMid.y, relativeThighMid.z]}
        rotation={[thighRotation.x, thighRotation.y, thighRotation.z]}
      >
        <cylinderGeometry args={[0.2, 0.2, thighLength, radialSegments]} />
        <meshStandardMaterial color={pantsColor} />
      </mesh>

      {/** Knee joint visualization (optional) */}
      <mesh position={[relativeKnee.x, relativeKnee.y, relativeKnee.z]}>
        <sphereGeometry args={[0.15, 8, 8]} />
        <meshStandardMaterial color={pantsColor} />
      </mesh>

      {/** Shin / Calf / Lower Leg */}
      <group name={name === BodyParts.legLeft ? BodyParts.lowerLegLeft : BodyParts.lowerLegRight}>
        {/** Shin */}
        <mesh
          position={[relativeShinMid.x, relativeShinMid.y, relativeShinMid.z]}
          rotation={[shinRotation.x, shinRotation.y, shinRotation.z]}
        >
          <cylinderGeometry args={[0.2, 0.25, shinLength, radialSegments]} />
          <meshStandardMaterial color={pantsColor} />
        </mesh>

        {/** Foot / Shoe */}
        <Shoe
          shoeColor={shoeColor}
          name={name === BodyParts.legLeft ? BodyParts.footLeft : BodyParts.footRight}
        />
      </group>
    </group>
  );
}

export default Leg;
