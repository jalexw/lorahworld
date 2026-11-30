"use client";

import FabricMaterial from "@/game/equipment/fabric/FabricMaterial";
import { resolveWornTorso } from "@/game/equipment/torso-wear-styles";
import { useMemo, useRef, type ReactElement } from "react";
import { extend, useFrame } from "@react-three/fiber";
import {
  CylinderGeometry,
  Mesh,
  MeshStandardMaterial,
  SphereGeometry,
  type Group,
} from "three";
import useControlledPlayer from "@/game/hooks/useControlledPlayer";
import usePhysicsEngine from "@/hooks/usePhysicsEngine";
import { useEquippedItem } from "@/stores/useInventoryStore";
import useHandednessStore from "@/stores/useHandednessStore";
import useLocalPlayerCombatStore from "@/stores/useLocalPlayerCombatStore";
import usePlayerMovementsStore from "@/stores/usePlayerMovementsStore";
import DefaultCharacterAppearance from "@/lib/DefaultCharacterAppearance";
import { usePlayerEquipment } from "@/stores/useEquipmentStore";
import {
  createStarterLoadout,
  resolveOutfitColors,
} from "@lorahworld/common/Equipment";
import HeldItemModel from "./HeldItemModel";
import { getHeldItemForwardTiltRadians } from "./HeldItemGrip";
import { getHeldItemSwapProgress } from "./heldItemSwap";
import useHeldItemSwapAnimation from "./useHeldItemSwapAnimation";
import {
  getFirstPersonActionKind,
  getFirstPersonHeldItemPose,
  type FirstPersonPoseAction,
  type FirstPersonPoseEquip,
} from "./firstPersonHeldItemPose";
import { getItemTypeDefinition } from "@lorahworld/common/Inventory";
import HeldBowDrawContext from "./bow/HeldBowDrawContext";
import HeldItemHolderContext, { type IHeldItemHolder } from "./held-item-holder";
import createLocalHeldBowDrawSource from "@/game/archery/local-held-bow-draw-source";
import useLocalPlayerBowStore from "@/stores/useLocalPlayerBowStore";
import { getBowAimWeight } from "@/game/archery/bow-draw-state";

extend({
  CylinderGeometry,
  SphereGeometry,
  Mesh,
  MeshStandardMaterial,
});

/**
 * Horizontal speed at which the walk bob reaches full amplitude — the run
 * threshold (see RUNNING_HORIZONTAL_SPEED in getDesiredMovementAnimation).
 */
const BOB_FULL_INTENSITY_SPEED = 5.5;
/** Sway phase rate while standing still, in radians/second (breathing). */
const BOB_IDLE_PHASE_RATE = 1.6;
/** Extra phase rate per unit of horizontal speed (the gait's footfalls). */
const BOB_PHASE_RATE_PER_SPEED = 1.2;

// Hand and forearm proportions, echoing the character rig's right arm (hand
// sphere 0.15, forearm 0.12→0.1) at slightly slimmer view model sizes.
const HAND_SPHERE_RADIUS = 0.13;
const FOREARM_LENGTH = 0.55;
const FOREARM_RADIUS_AT_HAND = 0.09;
const FOREARM_RADIUS_AT_ELBOW = 0.115;
const SLEEVE_LENGTH = 0.22;
const SLEEVE_RADIUS = 0.14;
const JOINT_SEGMENTS = 12;

/**
 * The first-person "view model": the equipped hotbar item and the hand
 * gripping it, rendered as a child of the camera (so it rides every camera
 * move for free) in the lower screen corner of the player's primary hand.
 *
 * The hand group's transform is driven every frame from
 * {@link getFirstPersonHeldItemPose}: the handedness-mirrored rest pose,
 * plus the swing/cast arc while the combat store holds an active one-shot
 * action (the same store the third-person action animations play from, so
 * the two views always agree on when a swing happens), plus a walk bob that
 * follows the locally predicted speed, plus the dip toward the pocket while
 * an equip swap plays — the item itself shrinks into the pocket and the new
 * one grows out of it through {@link useHeldItemSwapAnimation}, exactly as
 * in the third-person hand.
 */
export default function FirstPersonHeldItem(): ReactElement | null {
  const handGroupRef = useRef<Group>(null);
  const bobPhaseRef = useRef<number>(0);

  const equipped = useEquippedItem();
  const handedness = useHandednessStore((state) => state.handedness);
  const player = useControlledPlayer();
  const physicsEngine = usePhysicsEngine();

  // The item on screen lags the equipped one by the stow half of a swap
  const { shownItemTypeId, itemGroupRef, swapRef } = useHeldItemSwapAnimation(
    equipped?.item_type_id ?? null,
  );

  const skinColor: string =
    player.appearance.skinColor ?? DefaultCharacterAppearance.skinColor;
  // A bow in the view model follows the local draw, with a fist drawing its
  // string (the view has no second hand of its own); it is held upright
  // already, so it never rights itself like the third-person one
  const bowDraw = useMemo(
    () =>
      createLocalHeldBowDrawSource({
        aimInThirdPerson: false,
        drawHandColor: skinColor,
      }),
    [skinColor],
  );
  // The view model's hand is the local player's own (a fishing rod says
  // where its tip is, for the line out to its float)
  const holder = useMemo(
    (): IHeldItemHolder => ({ uid: player.uid, view: "first_person" }),
    [player.uid],
  );
  // The sleeve is whatever is worn on the torso (bare skin when nothing is),
  // exactly as the third-person rig paints it
  const equipment = usePlayerEquipment(player.uid);
  const loadout = equipment ?? createStarterLoadout(player.appearance);
  const shirtColor: string = resolveOutfitColors(loadout).shirt ?? skinColor;
  // A tunic's, robe's or gown's long sleeve covers the forearm to the wrist,
  // in its print if it has one
  const wornTorso = resolveWornTorso(loadout.torso);
  const longSleeved: boolean = wornTorso?.style.sleeves === "long";
  const forearmColor: string = longSleeved ? shirtColor : skinColor;

  useFrame((_state, delta: number) => {
    const handGroup = handGroupRef.current;
    if (!handGroup) {
      return;
    }

    // The bob follows the locally predicted velocity like the movement
    // animations do, falling back to the last server broadcast.
    let horizontalSpeed: number = 0;
    if (physicsEngine.hasPlayer(player.uid)) {
      const velocity = physicsEngine.getVelocity(player.uid);
      horizontalSpeed = Math.hypot(velocity[0], velocity[2]);
    } else {
      const movement =
        usePlayerMovementsStore.getState().player_positions[player.uid];
      if (movement) {
        horizontalSpeed = Math.hypot(
          movement.velocity[0],
          movement.velocity[2],
        );
      }
    }
    bobPhaseRef.current +=
      delta *
      (BOB_IDLE_PHASE_RATE + BOB_PHASE_RATE_PER_SPEED * horizontalSpeed);

    const nowMs: number = performance.now();

    // Read the combat store like the animation controller does: via
    // getState() from the frame loop, so triggering a swing re-renders
    // nothing.
    const storedAction = useLocalPlayerCombatStore.getState().action;
    let action: FirstPersonPoseAction | null = null;
    if (storedAction) {
      const elapsedMs: number = nowMs - storedAction.startedAtMs;
      const kind = getFirstPersonActionKind(storedAction.clipId);
      if (kind && elapsedMs < storedAction.durationMs) {
        action = { kind, progress: elapsedMs / storedAction.durationMs };
      }
    }

    // The swap in flight, if any, dips the whole hand toward the pocket
    const swap = swapRef.current;
    const equip: FirstPersonPoseEquip | null = swap
      ? { progress: getHeldItemSwapProgress(swap, nowMs) }
      : null;

    // A bow in hand comes up into the aim while it is drawn and loosed
    const shownBow: boolean =
      shownItemTypeId !== null &&
      getItemTypeDefinition(shownItemTypeId).use_action?.kind === "bow";
    const bowAim: number = shownBow
      ? getBowAimWeight(useLocalPlayerBowStore.getState(), nowMs)
      : 0;

    const pose = getFirstPersonHeldItemPose({
      handedness,
      action,
      equip,
      bob: {
        phase: bobPhaseRef.current,
        intensity: horizontalSpeed / BOB_FULL_INTENSITY_SPEED,
      },
      bow: bowAim > 0 ? { aim: bowAim } : null,
    });
    handGroup.position.set(...pose.position);
    handGroup.rotation.set(...pose.rotation);
  });

  // Mirror factor for the static arm geometry: the left forearm slants down
  // toward the opposite screen corner.
  const m: number = handedness === "left" ? -1 : 1;

  // The hand and item groups stay mounted while the hand is empty, so their
  // per-frame poses are already in place on the frame a swap draws an item
  // out of the pocket into an empty hand — nothing pops in at the origin.
  return (
    <group ref={handGroupRef}>
      {shownItemTypeId && (
        <>
          {/** Fist gripping the item */}
          <mesh>
            <sphereGeometry
              args={[HAND_SPHERE_RADIUS, JOINT_SEGMENTS, JOINT_SEGMENTS]}
            />
            <meshStandardMaterial color={skinColor} />
          </mesh>

          {/** Forearm reaching up from off-screen: hangs from the fist,
              leaning back toward the camera and out toward the screen edge */}
          <group rotation={[-0.55, 0, m * 0.3]}>
            <mesh position={[0, -FOREARM_LENGTH / 2, 0]}>
              <cylinderGeometry
                args={[
                  FOREARM_RADIUS_AT_HAND,
                  FOREARM_RADIUS_AT_ELBOW,
                  FOREARM_LENGTH,
                  JOINT_SEGMENTS,
                ]}
              />
              <FabricMaterial color={forearmColor} pattern={longSleeved ? wornTorso?.pattern : null} />
            </mesh>
            {/** Shirt sleeve at the elbow end, so the bare arm reads as the
                character's rather than a floating prop */}
            <mesh position={[0, -FOREARM_LENGTH + SLEEVE_LENGTH / 2, 0]}>
              <cylinderGeometry
                args={[
                  SLEEVE_RADIUS,
                  SLEEVE_RADIUS,
                  SLEEVE_LENGTH,
                  JOINT_SEGMENTS,
                ]}
              />
              <meshStandardMaterial color={shirtColor} />
            </mesh>
          </group>
        </>
      )}

      {/** The item, gripped like the third-person hand grips it — grip at
          the origin, length along +Y, tipped forward by the item's carry
          tilt. Item models face +Z (an axe's edge leads that way) while the
          camera looks down -Z, so the whole grip is turned about to face
          away from the camera first; inside it, forward is +Z exactly as in
          the third-person hand. The swap animation scales and tucks the
          group around the item. */}
      <group rotation={[0, Math.PI, 0]}>
        <group ref={itemGroupRef}>
          {shownItemTypeId && (
            <group
              rotation={[getHeldItemForwardTiltRadians(shownItemTypeId), 0, 0]}
            >
              <HeldItemHolderContext.Provider value={holder}>
                <HeldBowDrawContext.Provider value={bowDraw}>
                  <HeldItemModel item_type_id={shownItemTypeId} />
                </HeldBowDrawContext.Provider>
              </HeldItemHolderContext.Provider>
            </group>
          )}
        </group>
      </group>
    </group>
  );
}
