"use client";

import { useMemo, type ReactNode, type RefObject } from "react";
import type { Group, MeshStandardMaterial } from "three";
import {
  getCharacterHeightScale,
  PlayerModelShape,
  type BodyType,
  type EyeType,
  type HairStyle,
  type IPlayerModelShape,
  type PlayerAppearanceDefinition,
} from "@lorahworld/common/player";
import type { ItemTypeId } from "@lorahworld/common/Inventory";
import BodyParts from "./CharacterBodyPartEnum";
import { CHARACTER_RIG_NAME } from "./character-rig-name";
import DefaultCharacterAppearance from "@/lib/DefaultCharacterAppearance";
import BaseCharacterModelJointsContext from "@/contexts/BaseCharacterModelJointsContext";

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
   * The animation's share of clips that keep the held item's carry pose —
   * `useCharacterAnimations` reports it — so the weapon arm holds the item
   * out in front while idling or walking but not through a swing, a cast
   * or a jump. Omitted (an unanimated rig) means the full carry pose.
   */
  heldItemCarryWeightRef?: RefObject<number>;
  /**
   * Nodes worn on the head, authored in head space (see `Head`): a mob
   * reusing the rig hangs its horns here so they follow head nods and scale
   * with the head. Players wear nothing.
   */
  headAccessory?: ReactNode;
  /**
   * The head sphere's material, for a mob wearing this rig to flash red on
   * damage the way the other mob models flash their bodies.
   */
  headMaterialRef?: RefObject<MeshStandardMaterial | null>;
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
 *
 * The rig's joints come from a {@link PlayerModelShape} built for this
 * appearance's body type, provided to the body-part components through
 * {@link BaseCharacterModelJointsContext} (shadowing any base shape provided
 * above). The appearance's height is applied as a uniform scale on the whole
 * rig rather than by resizing the joints: the animation clips' position
 * tracks are authored in the classic rig's units, and a scaled parent group
 * shrinks or stretches that motion in proportion — so a crouch drops a short
 * character exactly as far as their shorter legs fold, and a held item scales
 * with the hand that grips it. Extra `children` (e.g. the overhead health
 * bar) stay outside the scaled group; anchoring those above the character is
 * the caller's business — measure the rendered rig with
 * `measureCharacterModelTopY`, or derive from `getCharacterHeightScale`.
 */
function CharacterModel({
  appearance,
  ref,
  heldItemTypeId = null,
  heldItemCarryWeightRef,
  headAccessory,
  headMaterialRef,
  children,
}: CharacterModelProps) {
  // Character sizes
  const headScale: number = appearance.headScale ?? 1;
  const bodyScale: number = appearance.bodyScale ?? 1;
  const eyeSize: number = appearance.eyeSize ?? 1;
  const heightScale: number = getCharacterHeightScale(appearance);
  const bodyType: BodyType =
    appearance.bodyType ?? DefaultCharacterAppearance.bodyType;

  const jointPositions: IPlayerModelShape = useMemo(
    () => new PlayerModelShape({ bodyType }),
    [bodyType],
  );

  // Skin & body
  const skinColor: string =
    appearance.skinColor ?? DefaultCharacterAppearance.skinColor;
  const eyeColor: string =
    appearance.eyeColor ?? DefaultCharacterAppearance.eyeColor;
  const eyeType: EyeType =
    appearance.eyeType ?? DefaultCharacterAppearance.eyeType;
  const hasGlasses: boolean = appearance.hasGlasses ?? false;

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
      <BaseCharacterModelJointsContext.Provider value={jointPositions}>
        {/* The whole rig scales uniformly with the appearance's height. The
            group is named so measuring code (e.g. the overhead health bar
            anchor) can find the rig without also measuring the extra
            children carried outside it. */}
        <group
          name={CHARACTER_RIG_NAME}
          scale={[heightScale, heightScale, heightScale]}
        >
          {/* Upper body: torso pivots at the hip center and carries head + arms */}
          <group position={[torsoBottom.x, torsoBottom.y, torsoBottom.z]}>
            <group name={BodyParts.torso}>
              <Torso
                shirtColor={shirtColor}
                pantsColor={pantsColor}
                bodyScale={bodyScale}
                bodyType={bodyType}
              />

              <Head
                skinColor={skinColor}
                headScale={headScale}
                eyeColor={eyeColor}
                eyeType={eyeType}
                eyeSize={eyeSize}
                hasGlasses={hasGlasses}
                hairStyle={hairStyle}
                hairColor={hairColor}
                headMaterialRef={headMaterialRef}
                accessory={headAccessory}
              />

              <Arm
                skinColor={skinColor}
                shirtColor={shirtColor}
                name={BodyParts.armLeft}
                bodyType={bodyType}
              />
              <Arm
                skinColor={skinColor}
                shirtColor={shirtColor}
                name={BodyParts.armRight}
                bodyType={bodyType}
                heldItemTypeId={heldItemTypeId}
                heldItemCarryWeightRef={heldItemCarryWeightRef}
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
        </group>
      </BaseCharacterModelJointsContext.Provider>

      {children}
    </group>
  );
}

export default CharacterModel;
