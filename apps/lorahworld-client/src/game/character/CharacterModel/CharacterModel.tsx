"use client";

import type { ReactNode, RefObject } from "react";
import type { Group } from "three";
import type {
  EyeType,
  HairStyle,
  IPlayerModelShape,
  PlayerAppearanceDefinition,
} from "@lorahworld/common/player";
import type { ItemTypeId } from "@lorahworld/common/Inventory";
import BodyParts from "./CharacterBodyPartEnum";
import DefaultCharacterAppearance from "@/lib/DefaultCharacterAppearance";
import useCharacterModelJoints from "@/game/character/hooks/useCharacterModelJoints";

import Torso from "./Torso";
import Head from "./Head";
import Leg from "./Leg";
import Arm from "./Arm";

export interface CharacterModelProps {
  ref: RefObject<Group | null>;
  appearance: PlayerAppearanceDefinition;
  /** Item the character is holding in their right hand, if any. */
  heldItemTypeId?: ItemTypeId | null;
  /**
   * Extra scene nodes carried by the character's root group (which the
   * position/rotation controllers drive), e.g. an overhead health bar. Not
   * part of the animated rig.
   */
  children?: ReactNode;
}

/**
 * The playable character model, built as a parented rig:
 *
 * - The `torso` group pivots at the hip center and carries the head and both
 *   arms, so torso bobs/leans move the whole upper body together.
 * - Each arm pivots at its shoulder, with a nested lower arm pivoting at the
 *   elbow.
 * - Each leg pivots at its hip (so it stays attached to the torso while
 *   swinging), with a nested lower leg pivoting at the knee.
 *
 * Animation keyframe tracks target the named groups (see
 * {@link BodyParts}), each of which rests at the identity transform inside an
 * unanimated "socket" group holding the joint offset.
 */
function CharacterModel({
  appearance,
  ref,
  heldItemTypeId = null,
  children,
}: CharacterModelProps) {
  const jointPositions: IPlayerModelShape = useCharacterModelJoints();

  // Character sizes
  const headScale: number = appearance.headScale ?? 1;
  const bodyScale: number = appearance.bodyScale ?? 1;
  const eyeSize: number = appearance.eyeSize ?? 1;

  // Skin & body
  const skinColor: string =
    appearance.skinColor ?? DefaultCharacterAppearance.skinColor;
  const eyeColor: string =
    appearance.eyeColor ?? DefaultCharacterAppearance.eyeColor;
  const eyeType: EyeType =
    appearance.eyeType ?? DefaultCharacterAppearance.eyeType;

  // Hair styles
  const hairStyle: HairStyle =
    appearance.hairStyle ?? DefaultCharacterAppearance.hairStyle;
  const hairColor: string =
    appearance.hairColor ?? DefaultCharacterAppearance.hairColor;

  // Outfit Styles
  const pantsColor: string =
    appearance.pantsColor ?? DefaultCharacterAppearance.pantsColor;
  const shoeColor: string =
    appearance.shoeColor ?? DefaultCharacterAppearance.shoeColor;
  const shirtColor: string =
    appearance.shirtColor ?? DefaultCharacterAppearance.shirtColor;

  const torsoBottom = jointPositions.torsoBottom;

  return (
    <group ref={ref}>
      {/* Upper body: torso pivots at the hip center and carries head + arms */}
      <group position={[torsoBottom.x, torsoBottom.y, torsoBottom.z]}>
        <group name={BodyParts.torso}>
          <Torso shirtColor={shirtColor} bodyScale={bodyScale} />

          <Head
            skinColor={skinColor}
            headScale={headScale}
            eyeColor={eyeColor}
            eyeType={eyeType}
            eyeSize={eyeSize}
            hairStyle={hairStyle}
            hairColor={hairColor}
          />

          <Arm
            skinColor={skinColor}
            shirtColor={shirtColor}
            name={BodyParts.armLeft}
          />
          <Arm
            skinColor={skinColor}
            shirtColor={shirtColor}
            name={BodyParts.armRight}
            heldItemTypeId={heldItemTypeId}
          />
        </group>
      </group>

      {/* Legs pivot at the hips */}
      <Leg
        pantsColor={pantsColor}
        shoeColor={shoeColor}
        name={BodyParts.legLeft}
      />
      <Leg
        pantsColor={pantsColor}
        shoeColor={shoeColor}
        name={BodyParts.legRight}
      />

      {children}
    </group>
  );
}

export default CharacterModel;
