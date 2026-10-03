"use client";

import type { ReactElement } from "react";
import BodyParts from "./CharacterBodyPartEnum";
import type { IPlayerModelShape } from "@lorahworld/common/player";
import useCharacterModelJoints from "@/game/character/hooks/useCharacterModelJoints";

import { extend } from "@react-three/fiber";
import {
  Mesh,
  MeshStandardMaterial,
  SphereGeometry,
} from "three";
import Shoe from "./Shoe";
import LegSegment from "./LegSegment";
import { trouserLegCover } from "./body/trouser-leg";
import type { IWornTrousers, TrouserFit } from "@/game/equipment/legwear-styles";

extend({
  SphereGeometry,
  Mesh,
  MeshStandardMaterial,
});

export interface LegProps {
  skinColor: string;
  /**
   * The trousers on the leg — their colour, cut and hem — or null for a
   * bare leg (nothing worn, or a skirt, which the torso hangs).
   */
  trousers: IWornTrousers | null;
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
  trousers,
  shoeColor,
  name,
}: LegProps): ReactElement {
  const jointPositions: IPlayerModelShape = useCharacterModelJoints();
  // Trousers cover the leg down to their hem (0 = bare, 2 = to the ankle)
  // in their cut; below it, and under a skirt, the leg is skin
  const pantsColor: string = trousers?.color ?? skinColor;
  const hem: number = trousers?.hem ?? 0;
  const fit: TrouserFit = trousers?.fit ?? "straight";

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
          <meshStandardMaterial color={hem > 0 ? pantsColor : skinColor} />
        </mesh>

        {/** Thigh / Upper Leg: turned on a lathe down from the hip */}
        <LegSegment
          segment="thigh"
          length={thighLength}
          radii={legs.thigh}
          cover={trouserLegCover("thigh", hem)}
          fit={fit}
          skinColor={skinColor}
          pantsColor={pantsColor}
        />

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
              <meshStandardMaterial color={hem > 1 ? pantsColor : skinColor} />
            </mesh>

            {/** Shin / Calf, down from the knee */}
            <LegSegment
              segment="shin"
              length={shinLength}
              radii={legs.shin}
              cover={trouserLegCover("shin", hem)}
              fit={fit}
              skinColor={skinColor}
              pantsColor={pantsColor}
            />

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
