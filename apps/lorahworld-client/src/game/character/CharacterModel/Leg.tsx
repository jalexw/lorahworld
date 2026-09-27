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
import Shoe from "./Shoe";

extend({
  CylinderGeometry,
  SphereGeometry,
  Mesh,
  MeshStandardMaterial,
});

export interface LegProps {
  skinColor: string;
  /** What the legs piece paints the leg, or null for a bare leg. */
  pantsColor: string | null;
  /** What the feet piece paints the shoe, or null for a bare foot. */
  shoeColor: string | null;
  name: typeof BodyParts.legLeft | typeof BodyParts.legRight;
}

/**
 * One leg of the character.
 *
 * The outer group is an unanimated "socket" placed at the hip joint; the named
 * group inside rests at the origin so animation rotation tracks pivot the whole
 * leg around the hip — keeping it attached to the torso while it swings. The
 * shin + shoe live in a nested `lowerLeg` group that pivots at the knee the
 * same way.
 */
function Leg({
  skinColor,
  pantsColor: wornPantsColor,
  shoeColor,
  name,
}: LegProps): ReactElement {
  const jointPositions: IPlayerModelShape = useCharacterModelJoints();
  const pantsColor: string = wornPantsColor ?? skinColor;

  if (name !== BodyParts.legLeft && name !== BodyParts.legRight) {
    throw new TypeError(
      "Invalid 'name' property for <Leg /> component of character model!",
    );
  }

  const isLeft: boolean = name === BodyParts.legLeft;

  const hipPosition = isLeft ? jointPositions.hipLeft : jointPositions.hipRight;
  const kneePosition = isLeft
    ? jointPositions.kneeLeft
    : jointPositions.kneeRight;
  const anklePosition = isLeft
    ? jointPositions.ankleLeft
    : jointPositions.ankleRight;

  // The legs hang straight down in the rest pose, so segment lengths are
  // simple y distances relative to the hip socket.
  const thighLength: number = hipPosition.y - kneePosition.y;
  const shinLength: number = kneePosition.y - anklePosition.y;

  const radialSegments: number = 12;
  const { legs } = jointPositions.rig;
  const hipSphereRadius: number = legs.hipSphereRadius;
  const kneeSphereRadius: number = legs.kneeSphereRadius;
  const jointSphereSegments: number = 12;

  const lowerLegName = isLeft ? BodyParts.lowerLegLeft : BodyParts.lowerLegRight;

  return (
    <group position={[hipPosition.x, hipPosition.y, hipPosition.z]}>
      <group name={name}>
        {/** Hip joint: rounds the connection between pelvis and thigh */}
        <mesh>
          <sphereGeometry
            args={[hipSphereRadius, jointSphereSegments, jointSphereSegments]}
          />
          <meshStandardMaterial color={pantsColor} />
        </mesh>

        {/** Thigh / Upper Leg */}
        <mesh position={[0, -thighLength / 2, 0]}>
          <cylinderGeometry
            args={[legs.thigh.top, legs.thigh.bottom, thighLength, radialSegments]}
          />
          <meshStandardMaterial color={pantsColor} />
        </mesh>

        {/** Lower leg pivots at the knee */}
        <group position={[0, -thighLength, 0]}>
          <group name={lowerLegName}>
            {/** Knee joint */}
            <mesh>
              <sphereGeometry
                args={[
                  kneeSphereRadius,
                  jointSphereSegments,
                  jointSphereSegments,
                ]}
              />
              <meshStandardMaterial color={pantsColor} />
            </mesh>

            {/** Shin / Calf */}
            <mesh position={[0, -shinLength / 2, 0]}>
              <cylinderGeometry
                args={[legs.shin.top, legs.shin.bottom, shinLength, radialSegments]}
              />
              <meshStandardMaterial color={pantsColor} />
            </mesh>

            {/** Foot / Shoe */}
            <Shoe
              skinColor={skinColor}
              shoeColor={shoeColor}
              name={isLeft ? BodyParts.footLeft : BodyParts.footRight}
            />
          </group>
        </group>
      </group>
    </group>
  );
}

export default Leg;
