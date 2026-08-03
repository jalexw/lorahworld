"use client";

import type { ReactElement } from "react";
import useCharacterModelJoints from "@/game/character/hooks/useCharacterModelJoints";
import type { IPlayerModelShape } from "@lorahworld/common/player";

export interface TorsoProps {
  shirtColor: string;
  bodyScale: number;
}

/**
 * Torso meshes, positioned relative to the torso bottom (hip center), which is
 * the origin of the animated `torso` group this component is rendered inside.
 * Built from stacked sections (pelvis, waist, chest, shoulder cap) that taper
 * into a V-shape, flattened front-to-back so the body reads as humanoid
 * instead of a plain cylinder.
 */
function Torso({ bodyScale, shirtColor }: TorsoProps): ReactElement {
  const jointPositions: IPlayerModelShape = useCharacterModelJoints();

  const torsoLength: number =
    jointPositions.torsoTop.y - jointPositions.torsoBottom.y;
  const torsoMidY: number = torsoLength / 2;

  const radialSegments: number = 20;
  const frontToBackFlattening: number = 0.85;

  // Section radii (x extent; z is flattened by the wrapper group scale)
  const pelvisRadius: number = 0.5;
  const waistBottomRadius: number = 0.48;
  const waistTopRadius: number = 0.42;
  const chestBottomRadius: number = waistTopRadius;
  const chestTopRadius: number = 0.56;

  const waistLength: number = torsoLength * 0.42;
  const chestLength: number = torsoLength * 0.46;
  const chestBottomY: number = 0; // local to torso midpoint
  const chestTopY: number = chestBottomY + chestLength;

  return (
    <group position={[0, torsoMidY, 0]}>
      <group
        scale={[bodyScale, bodyScale, frontToBackFlattening * bodyScale]}
      >
        {/* Pelvis: squashed sphere rounding out the bottom of the torso over the hips */}
        <mesh position={[0, -torsoMidY + 0.15, 0]} scale={[1, 0.55, 1]}>
          <sphereGeometry args={[pelvisRadius, radialSegments, 12]} />
          <meshStandardMaterial color={shirtColor} />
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
