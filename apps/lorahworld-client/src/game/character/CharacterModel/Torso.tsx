"use client";

import type { ReactElement } from "react";
import useCharacterModelJoints from "@/game/character/hooks/useCharacterModelJoints";
import type { BodyType, IPlayerModelShape } from "@lorahworld/common/player";

export interface TorsoProps {
  shirtColor: string;
  pantsColor: string;
  bodyScale: number;
  bodyType: BodyType;
}

/**
 * Torso section radii per body type (x extent; z is flattened by the wrapper
 * group scale). The male build is the classic broad-shouldered V-taper; the
 * female build softens the chest taper toward the narrower shoulder line the
 * rig places the arms on (see PlayerModelShape), slims the waist, and rounds
 * the hips slightly, so the silhouette reads as an hourglass rather than a
 * wedge.
 */
const TORSO_RADII: Record<
  BodyType,
  {
    pelvis: number;
    waistBottom: number;
    waistTop: number;
    chestTop: number;
  }
> = {
  male: {
    pelvis: 0.5,
    waistBottom: 0.48,
    waistTop: 0.42,
    chestTop: 0.56,
  },
  female: {
    pelvis: 0.52,
    waistBottom: 0.42,
    waistTop: 0.32,
    chestTop: 0.46,
  },
};

/**
 * Torso meshes, positioned relative to the torso bottom (hip center), which is
 * the origin of the animated `torso` group this component is rendered inside.
 * Built from stacked sections (pelvis, waist, chest, shoulder cap) that taper
 * into a V-shape, flattened front-to-back so the body reads as humanoid
 * instead of a plain cylinder.
 */
function Torso({
  bodyScale,
  bodyType,
  shirtColor,
  pantsColor,
}: TorsoProps): ReactElement {
  const jointPositions: IPlayerModelShape = useCharacterModelJoints();

  const torsoLength: number =
    jointPositions.torsoTop.y - jointPositions.torsoBottom.y;
  const torsoMidY: number = torsoLength / 2;

  const radialSegments: number = 20;
  const frontToBackFlattening: number = 0.85;
  // The pelvis is flatter front-to-back than the torso above it (on top of
  // the wrapper group's flattening) and sits nudged toward the back (-z):
  // a round, centered profile bulges forward below the shirt hem and reads
  // as a belly rather than hips. Flat at the front, curved at the seat,
  // flared at the sides is the human read.
  const pelvisFrontToBackFlattening: number = 0.75;
  const pelvisBackwardOffset: number = -0.04;

  const radii = TORSO_RADII[bodyType];
  const pelvisRadius: number = radii.pelvis;
  const waistBottomRadius: number = radii.waistBottom;
  const waistTopRadius: number = radii.waistTop;
  const chestBottomRadius: number = waistTopRadius;
  const chestTopRadius: number = radii.chestTop;

  const waistLength: number = torsoLength * 0.42;
  const chestLength: number = torsoLength * 0.46;
  const chestBottomY: number = 0; // local to torso midpoint
  const chestTopY: number = chestBottomY + chestLength;

  return (
    <group position={[0, torsoMidY, 0]}>
      <group
        scale={[bodyScale, bodyScale, frontToBackFlattening * bodyScale]}
      >
        {/* Pelvis: hip-flared ellipsoid forming the seat of the pants,
            pants-colored. Wider than the waist cylinder above at the sides
            (the hips flare out below the shirt hem) but kept flat at the
            front and rounded only toward the seat. */}
        <mesh
          position={[0, -torsoMidY + 0.15, pelvisBackwardOffset]}
          scale={[1, 0.55, pelvisFrontToBackFlattening]}
        >
          <sphereGeometry args={[pelvisRadius, radialSegments, 12]} />
          <meshStandardMaterial color={pantsColor} />
        </mesh>

        {/* Waist */}
        <mesh position={[0, chestBottomY - waistLength / 2, 0]}>
          <cylinderGeometry
            args={[
              waistTopRadius,
              waistBottomRadius,
              waistLength,
              radialSegments,
            ]}
          />
          <meshStandardMaterial color={shirtColor} />
        </mesh>

        {/* Chest: tapers wider toward the shoulders */}
        <mesh position={[0, chestBottomY + chestLength / 2, 0]}>
          <cylinderGeometry
            args={[
              chestTopRadius,
              chestBottomRadius,
              chestLength,
              radialSegments,
            ]}
          />
          <meshStandardMaterial color={shirtColor} />
        </mesh>

        {/* Shoulder line: squashed sphere capping the chest */}
        <mesh position={[0, chestTopY, 0]} scale={[1, 0.45, 1]}>
          <sphereGeometry args={[chestTopRadius, radialSegments, 12]} />
          <meshStandardMaterial color={shirtColor} />
        </mesh>
      </group>
    </group>
  );
}

export default Torso;
