"use client";

import { useEffect, useMemo, type ReactElement } from "react";
import BodyParts from "./CharacterBodyPartEnum";
import type { BodyType, IPlayerModelShape } from "@lorahworld/common/player";
import type { ItemTypeId } from "@lorahworld/common/Inventory";
import type { RefObject } from "react";
import SwappableHeldItem from "@/game/items/SwappableHeldItem";
import useHeldItemCarryPose from "@/game/items/useHeldItemCarryPose";
import useCharacterModelJoints from "@/game/character/hooks/useCharacterModelJoints";

import { extend } from "@react-three/fiber";
import {
  Mesh,
  MeshStandardMaterial,
  SphereGeometry,
  TorusGeometry,
  Vector3,
  Euler,
  Quaternion,
} from "three";
import {
  createRoundedLimbGeometry,
  forearmRadius,
  upperArmRadius,
} from "./body/limb-geometry";
import { getHandGeometry } from "./body/hand-geometry";
import Pauldron from "./Pauldron";

extend({
  SphereGeometry,
  TorusGeometry,
  Mesh,
  MeshStandardMaterial,
});

export interface ArmProps {
  skinColor: string;
  /** What the torso piece paints the sleeve and shoulder, or null for bare. */
  shirtColor: string | null;
  /** The sleeve runs to the wrist (a tunic, a robe) rather than ending above the elbow. */
  longSleeves?: boolean;
  /** A worn cuirass's colour: a metal pauldron caps the shoulder. */
  pauldronColor?: string | null;
  name: typeof BodyParts.armLeft | typeof BodyParts.armRight;
  bodyType: BodyType;
  /** Item held in this arm's hand, if any. */
  heldItemTypeId?: ItemTypeId | null;
  /**
   * The animation's share of clips that keep the held item's carry pose
   * (see `useCharacterAnimations`); taken as 1 when absent. Read from the
   * frame loop, never subscribed to.
   */
  heldItemCarryWeightRef?: RefObject<number>;
}

/** A short sleeve's turned-up cuff: a soft, slim roll rather than a ring. */
const SLEEVE_CUFF_TUBE: number = 0.011;
/** A long sleeve's cuff at the wrist. */
const WRIST_CUFF_TUBE: number = 0.014;

// Helper function to calculate rotation to align a limb (+y) with direction vector
function calculateCylinderRotation(from: Vector3, to: Vector3): Euler {
  const direction = new Vector3().subVectors(to, from).normalize();

  // Default cylinder orientation is along Y axis (0, 1, 0)
  const defaultUp = new Vector3(0, 1, 0);

  // Calculate rotation quaternion to align default orientation with direction
  const quaternion = new Quaternion().setFromUnitVectors(defaultUp, direction);

  // Convert quaternion to euler angles
  return new Euler().setFromQuaternion(quaternion);
}

/**
 * One arm of the character, parented inside the animated `torso` group.
 *
 * The outer group is an unanimated "socket" placed at the shoulder joint
 * (relative to the torso bottom); the named group inside rests at the origin
 * so animation rotation tracks pivot the whole arm around the shoulder.
 * The forearm + hand live in a nested `lowerArm` group that pivots at the
 * elbow the same way, and the hand — with the held item — in a `hand` group
 * pivoting at the wrist, which a strike clip turns to angle the weapon.
 *
 * Around each animated group sits one more unanimated "carry" group, which
 * `useHeldItemCarryPose` rotates to hold the equipped item out in front (the
 * item type's grip decides how far, and how much of the stride's swing the
 * arm gives up); the clips compose on top of it, and a third carry group at
 * the hand rotates the item back so it keeps its configured tilt.
 */
function Arm({
  skinColor,
  shirtColor: wornShirtColor,
  longSleeves = false,
  pauldronColor = null,
  name,
  bodyType,
  heldItemTypeId = null,
  heldItemCarryWeightRef,
}: ArmProps): ReactElement {
  const jointPositions: IPlayerModelShape = useCharacterModelJoints();
  const shirtColor: string = wornShirtColor ?? skinColor;
  const carryPose = useHeldItemCarryPose(
    heldItemTypeId,
    heldItemCarryWeightRef,
  );

  if (name !== BodyParts.armLeft && name !== BodyParts.armRight) {
    throw new TypeError(
      "Invalid 'name' property for <Arm /> component of character model!",
    );
  }

  const isLeft: boolean = name === BodyParts.armLeft;

  const shoulderPosition = isLeft
    ? jointPositions.shoulderLeft
    : jointPositions.shoulderRight;
  const elbowPosition = isLeft
    ? jointPositions.elbowLeft
    : jointPositions.elbowRight;
  const handPosition = isLeft
    ? jointPositions.handLeft
    : jointPositions.handRight;

  // The arm is parented inside the torso group, whose origin is the torso
  // bottom (hip center); the socket offset is relative to that origin.
  const torsoOrigin = jointPositions.torsoBottom;
  const socketOffset = new Vector3(
    shoulderPosition.x - torsoOrigin.x,
    shoulderPosition.y - torsoOrigin.y,
    shoulderPosition.z - torsoOrigin.z,
  );

  // Positions relative to the shoulder joint (the animated group's origin)
  const relativeElbow = new Vector3(
    elbowPosition.x - shoulderPosition.x,
    elbowPosition.y - shoulderPosition.y,
    elbowPosition.z - shoulderPosition.z,
  );
  // Position of the hand relative to the elbow joint (the lower arm's origin)
  const relativeHand = new Vector3(
    handPosition.x - elbowPosition.x,
    handPosition.y - elbowPosition.y,
    handPosition.z - elbowPosition.z,
  );

  const upperArmLength: number = relativeElbow.length();
  const forearmLength: number = relativeHand.length();

  const zero = new Vector3(0, 0, 0);
  const upperArmRotation = calculateCylinderRotation(zero, relativeElbow);
  const forearmRotation = calculateCylinderRotation(zero, relativeHand);

  // Arm thickness comes from the rig's proportions, per body type: the
  // shoulder sphere caps the deltoid and the upper arm swells below it by
  // the rig's `deltoid` — the male builds' broad, defined shoulder is most
  // of what reads as masculine, so the female builds slim both, and the
  // upper-arm sleeve with them.
  const { arms } = jointPositions.rig;
  const shoulderSphereRadius: number = arms.shoulderSphereRadius[bodyType];
  const upperArmRadii = arms.upperArm[bodyType];
  const deltoid: number = arms.deltoid[bodyType];
  const elbowSphereRadius: number = arms.elbowSphereRadius;
  const handSphereRadius: number = arms.handSphereRadius;
  const jointSphereSegments: number = 24;

  // The segments are turned on a lathe from the near joint toward the far
  // one: a shoulder's bulk easing to the elbow, a forearm full below the
  // elbow and slim at the wrist
  const upperArmGeometry = useMemo(
    () => createRoundedLimbGeometry(upperArmLength, upperArmRadius(upperArmRadii, deltoid)),
    [upperArmLength, upperArmRadii, deltoid],
  );
  const forearmGeometry = useMemo(
    () => createRoundedLimbGeometry(forearmLength, forearmRadius(arms.forearm)),
    [forearmLength, arms.forearm],
  );
  useEffect(
    () => () => {
      upperArmGeometry.dispose();
      forearmGeometry.dispose();
    },
    [upperArmGeometry, forearmGeometry],
  );
  // A short sleeve ends in a turned-up cuff just above the elbow, a long
  // one at the wrist (over the forearm, painted the sleeve's colour)
  const sleeved: boolean = wornShirtColor !== null;
  const long: boolean = sleeved && longSleeves;
  const cuffPosition = relativeElbow.clone().multiplyScalar(0.9);
  const cuffRadius: number = upperArmRadii.top + (upperArmRadii.bottom - upperArmRadii.top) * 0.9;
  const wristCuffPosition = relativeHand.clone().multiplyScalar(0.84);
  const wristCuffRadius: number = arms.forearm.top + (arms.forearm.bottom - arms.forearm.top) * 0.84;
  const forearmColor: string = long ? shirtColor : skinColor;

  const handGeometry = getHandGeometry(handSphereRadius, isLeft ? -1 : 1);

  const lowerArmName = isLeft
    ? BodyParts.lowerArmLeft
    : BodyParts.lowerArmRight;
  const handName = isLeft ? BodyParts.handLeft : BodyParts.handRight;

  return (
    <group position={[socketOffset.x, socketOffset.y, socketOffset.z]}>
      <group ref={carryPose.shoulderGroupRef}>
        <group ref={carryPose.armGroupRef} name={name}>
          {/** Shoulder joint: shirt-colored ball blending the arm into the torso */}
          <mesh>
            <sphereGeometry
              args={[
                shoulderSphereRadius,
                jointSphereSegments,
                jointSphereSegments,
              ]}
            />
            <meshStandardMaterial color={shirtColor} />
          </mesh>

          {/** Upper Arm (shirt sleeve) */}
          <mesh
            geometry={upperArmGeometry}
            rotation={[
              upperArmRotation.x,
              upperArmRotation.y,
              upperArmRotation.z,
            ]}
            dispose={null}
          >
            <meshStandardMaterial color={shirtColor} />
          </mesh>
          {pauldronColor !== null && (
            <Pauldron
              color={pauldronColor}
              radius={shoulderSphereRadius}
              side={isLeft ? -1 : 1}
            />
          )}

          {sleeved && !long && (
            <group
              position={[cuffPosition.x, cuffPosition.y, cuffPosition.z]}
              rotation={[
                upperArmRotation.x,
                upperArmRotation.y,
                upperArmRotation.z,
              ]}
            >
              <mesh rotation={[Math.PI / 2, 0, 0]}>
                <torusGeometry args={[cuffRadius, SLEEVE_CUFF_TUBE, 10, 32]} />
                <meshStandardMaterial color={shirtColor} />
              </mesh>
            </group>
          )}

          {/** Lower arm pivots at the elbow */}
          <group position={[relativeElbow.x, relativeElbow.y, relativeElbow.z]}>
            <group ref={carryPose.elbowGroupRef}>
              <group ref={carryPose.lowerArmGroupRef} name={lowerArmName}>
                {/** Elbow */}
                <mesh>
                  <sphereGeometry
                    args={[
                      elbowSphereRadius,
                      jointSphereSegments,
                      jointSphereSegments,
                    ]}
                  />
                  <meshStandardMaterial color={forearmColor} />
                </mesh>

                {/** Forearm */}
                <mesh
                  geometry={forearmGeometry}
                  rotation={[
                    forearmRotation.x,
                    forearmRotation.y,
                    forearmRotation.z,
                  ]}
                  dispose={null}
                >
                  <meshStandardMaterial color={forearmColor} />
                </mesh>
                {long && (
                  <group
                    position={[wristCuffPosition.x, wristCuffPosition.y, wristCuffPosition.z]}
                    rotation={[forearmRotation.x, forearmRotation.y, forearmRotation.z]}
                  >
                    <mesh rotation={[Math.PI / 2, 0, 0]}>
                      <torusGeometry args={[wristCuffRadius + 0.004, WRIST_CUFF_TUBE, 10, 32]} />
                      <meshStandardMaterial color={shirtColor} />
                    </mesh>
                  </group>
                )}

                {/** The hand, pivoting at the wrist: a strike clip angles the
                held item with it */}
                <group
                  position={[relativeHand.x, relativeHand.y, relativeHand.z]}
                >
                  <group name={handName}>
                    {/** A mitten with a thumb, shared by every hand this size */}
                    <mesh geometry={handGeometry} dispose={null}>
                      <meshStandardMaterial color={skinColor} />
                    </mesh>

                    {/** Held item, gripped at the hand so arm swings carry it;
                    the carry group undoes the arm's carry raise so the item
                    keeps its tilt, and swaps play the pocket animation
                    (SwappableHeldItem) */}
                    <group ref={carryPose.itemGroupRef}>
                      <SwappableHeldItem
                        item_type_id={heldItemTypeId}
                        position={[0, 0, 0]}
                      />
                    </group>
                  </group>
                </group>
              </group>
            </group>
          </group>
        </group>
      </group>
    </group>
  );
}

export default Arm;
