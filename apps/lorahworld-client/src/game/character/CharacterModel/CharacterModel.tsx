"use client";

import { useMemo, type ReactNode, type RefObject } from "react";
import type { Group, MeshStandardMaterial } from "three";
import {
  getCharacterHeightScale,
  PlayerModelShape,
  resolveFaceFeatures,
  resolveRigStyleId,
  type RigStyleId,
  type BodyType,
  type EyeType,
  type HairStyle,
  type IFaceFeatures,
  type IPlayerModelShape,
  type PlayerAppearanceDefinition,
} from "@lorahworld/common/player";
import type { ItemTypeId } from "@lorahworld/common/Inventory";
import {
  createStarterLoadout,
  getWornItemColor,
  getWornItemPattern,
  resolveOutfitColors,
  type EquipmentLoadout,
  type IOutfitColors,
} from "@lorahworld/common/Equipment";
import { getHeadWearableModel } from "@/game/equipment/wearable-models";
import { resolveWornLegwear, type IWornLegwear } from "@/game/equipment/legwear-styles";
import { resolveWornTorso, type IWornTorso } from "@/game/equipment/torso-wear-styles";
import { resolveWornFootwear, type IWornFootwear } from "@/game/equipment/footwear-styles";
import BodyParts from "./CharacterBodyPartEnum";
import { CHARACTER_RIG_NAME } from "./character-rig-name";
import DefaultCharacterAppearance from "@/lib/DefaultCharacterAppearance";
import BaseCharacterModelJointsContext from "@/contexts/BaseCharacterModelJointsContext";

import Torso from "./Torso";
import Head from "./Head";
import Leg from "./Leg";
import Arm from "./Arm";
import Skirt from "./Skirt";
import Cuirass from "./Cuirass";
import Sash, { defaultSashColor } from "./Sash";

/** How far a tunic's or robe's hem hangs outside a skirt worn under it. */
const HEM_OVER_SKIRT_OUTSET: number = 0.022;

export interface CharacterModelProps {
  ref: RefObject<Group | null>;
  appearance: PlayerAppearanceDefinition;
  /** Item the character is holding in their right hand, if any. */
  heldItemTypeId?: ItemTypeId | null;
  /**
   * What the character wears (see `@lorahworld/common/Equipment`): the
   * torso, legs and feet pieces paint the rig's body parts (bare where
   * nothing is worn — skin, and no shoes) — trousers in their cut down to
   * their hem, a skirt hung from the waistband (`LEGWEAR_STYLES`) —, the
   * head piece hangs its model in head space. A player's live equipment, a
   * mob's fixed loadout, or the editor's try-on. Omitted, the character is dressed in the starter
   * outfit dyed their appearance's default colours — what a lobby headshot
   * or a wiki preview shows.
   */
  equipment?: EquipmentLoadout | null;
  /**
   * The animation's share of clips that keep the held item's carry pose —
   * `useCharacterAnimations` reports it — so the weapon arm holds the item
   * out in front while idling or walking but not through a swing, a cast
   * or a jump. Omitted (an unanimated rig) means the full carry pose.
   */
  heldItemCarryWeightRef?: RefObject<number>;
  /**
   * Extra nodes on the head beyond what is worn, authored in head space
   * (see `Head`): a mob reusing the rig hangs its horns here so they
   * follow head nods and scale with the head. Hats come from `equipment`.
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
 * - The `body` group holds everything below, resting at the rig's origin
 *   (on the ground under the hips): a strike that spins the character
 *   round or leaves the ground moves the whole of them through it.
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
  equipment,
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

  const rigStyle: RigStyleId = resolveRigStyleId(appearance);

  const jointPositions: IPlayerModelShape = useMemo(
    () => new PlayerModelShape({ bodyType, rigStyle }),
    [bodyType, rigStyle],
  );

  // Skin & body
  const skinColor: string =
    appearance.skinColor ?? DefaultCharacterAppearance.skinColor;
  const eyeColor: string =
    appearance.eyeColor ?? DefaultCharacterAppearance.eyeColor;
  const eyeType: EyeType =
    appearance.eyeType ?? DefaultCharacterAppearance.eyeType;
  const hasGlasses: boolean = appearance.hasGlasses ?? false;
  const face: IFaceFeatures = useMemo(
    () => resolveFaceFeatures(appearance),
    [
      appearance.cheekbones,
      appearance.eyeSpacing,
      appearance.mouthStyle,
      appearance.smile,
      appearance.noseStyle,
      appearance.noseSize,
      appearance.chinStyle,
      appearance.earStyle,
      appearance.blush,
      appearance.freckles,
    ],
  );

  // Hair styles
  const hairStyle: HairStyle =
    appearance.hairStyle ?? DefaultCharacterAppearance.hairStyle;
  const hairColor: string =
    appearance.hairColor ?? DefaultCharacterAppearance.hairColor;

  // Outfit: painted from what is worn (the appearance's shirt/pants/shoe
  // colours are only the *default* dyes of the starter outfit)
  const loadout: EquipmentLoadout = useMemo(
    () => equipment ?? createStarterLoadout(appearance),
    [equipment, appearance],
  );
  const outfit: IOutfitColors = useMemo(
    () => resolveOutfitColors(loadout),
    [loadout],
  );
  // Trousers dress the legs down to their hem; a skirt hangs from the torso
  const legwear: IWornLegwear = useMemo(
    () => resolveWornLegwear(loadout.legs),
    [loadout],
  );
  // The torso piece's cut: its sleeves, neckline, a hem below the belt (a
  // dress's skirt), a sash, plate — and its print
  const torso: IWornTorso | null = useMemo(
    () => resolveWornTorso(loadout.torso),
    [loadout],
  );
  const pauldronColor: string | null = torso?.style.plate?.pauldrons ? torso.color : null;
  // A dress's sash, tied over whatever its hem hangs out over
  const sashColor: string | null = torso?.style.sash
    ? (torso.style.sash.color ?? defaultSashColor(torso.color))
    : null;
  const hemOutset: number = legwear.skirt ? HEM_OVER_SKIRT_OUTSET : 0;
  // Shoes or boots, and of what
  const footwear: IWornFootwear | null = useMemo(
    () => resolveWornFootwear(loadout.feet),
    [loadout],
  );
  const headWearable = loadout.head
    ? getHeadWearableModel(loadout.head.item_type_id)
    : null;
  const headWearableColor: string | null = loadout.head
    ? getWornItemColor(loadout.head)
    : null;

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
          {/* The whole body, resting at the rig's origin: only a strike that
              spins the character round or lifts them off their feet moves it */}
          <group name={BodyParts.body}>
            {/* Upper body: torso pivots at the hip center and carries head + arms */}
            <group position={[torsoBottom.x, torsoBottom.y, torsoBottom.z]}>
              <group name={BodyParts.torso}>
                <Torso
                  skinColor={skinColor}
                  shirtColor={outfit.shirt}
                  shirtPattern={torso?.pattern ?? null}
                  neckline={torso?.style.neckline ?? null}
                  pantsColor={outfit.pants}
                  beltHidden={torso?.style.dress ?? false}
                  bodyScale={bodyScale}
                  bodyType={bodyType}
                />
                {legwear.skirt && (
                  <Skirt
                    style={legwear.skirt.style}
                    color={legwear.skirt.color}
                    pattern={legwear.skirt.pattern}
                    bodyType={bodyType}
                    bodyScale={bodyScale}
                  />
                )}
                {torso?.style.hem && (
                  <Skirt
                    style={torso.style.hem}
                    color={torso.color}
                    pattern={torso.pattern}
                    bodyType={bodyType}
                    bodyScale={bodyScale}
                    outset={hemOutset}
                    under={
                      legwear.skirt
                        ? { style: legwear.skirt.style, clearance: HEM_OVER_SKIRT_OUTSET }
                        : null
                    }
                  />
                )}
                {sashColor !== null && (
                  <Sash
                    color={sashColor}
                    bodyType={bodyType}
                    bodyScale={bodyScale}
                    outset={torso?.style.hem ? hemOutset : 0}
                  />
                )}
                {torso?.style.plate && (
                  <Cuirass color={torso.color} bodyType={bodyType} bodyScale={bodyScale} />
                )}

                <Head
                  skinColor={skinColor}
                  bodyType={bodyType}
                  headScale={headScale}
                  eyeColor={eyeColor}
                  eyeType={eyeType}
                  eyeSize={eyeSize}
                  face={face}
                  hasGlasses={hasGlasses}
                  hairStyle={hairStyle}
                  hairColor={hairColor}
                  headCovering={headWearable?.covering ?? null}
                  headMaterialRef={headMaterialRef}
                  accessory={
                    <>
                      {headWearable && headWearableColor !== null && (
                        <headWearable.Model
                          color={headWearableColor}
                          pattern={loadout.head ? getWornItemPattern(loadout.head) : null}
                          hairStyle={hairStyle}
                        />
                      )}
                      {headAccessory}
                    </>
                  }
                />

                <Arm
                  skinColor={skinColor}
                  shirtColor={outfit.shirt}
                  shirtPattern={torso?.pattern ?? null}
                  sleeves={torso?.style.sleeves}
                  pauldronColor={pauldronColor}
                  name={BodyParts.armLeft}
                  bodyType={bodyType}
                />
                <Arm
                  skinColor={skinColor}
                  shirtColor={outfit.shirt}
                  shirtPattern={torso?.pattern ?? null}
                  sleeves={torso?.style.sleeves}
                  pauldronColor={pauldronColor}
                  name={BodyParts.armRight}
                  bodyType={bodyType}
                  heldItemTypeId={heldItemTypeId}
                  heldItemCarryWeightRef={heldItemCarryWeightRef}
                />
              </group>
            </group>

            {/* Legs pivot at the hips */}
            <Leg
              skinColor={skinColor}
              trousers={legwear.trousers}
              footwear={footwear}
              name={BodyParts.legLeft}
            />
            <Leg
              skinColor={skinColor}
              trousers={legwear.trousers}
              footwear={footwear}
              name={BodyParts.legRight}
            />
          </group>
        </group>
      </BaseCharacterModelJointsContext.Provider>

      {children}
    </group>
  );
}

export default CharacterModel;
