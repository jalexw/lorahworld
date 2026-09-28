"use client";

import {
  canLooseAtDrawFraction,
  getBowDrawSeconds,
  getBowForItemType,
  resolveArcheryModifiers,
  type BowDefinition,
} from "@lorahworld/common/Archery";
import { countItemsOfType } from "@lorahworld/common/Inventory";
import type GameServerConnection from "@/lib/GameServerConnection";
import useInventoryStore from "@/stores/useInventoryStore";
import usePointerLockStore from "@/stores/usePointerLockStore";
import useGameMenuOpenStore from "@/stores/useGameMenuOpenStore";
import useInventoryOpenStore from "@/stores/useInventoryOpenStore";
import useSkillsOpenStore from "@/stores/useSkillsOpenStore";
import usePlayerStatesStore from "@/stores/usePlayerStatesStore";
import useSkillsStore from "@/stores/useSkillsStore";
import useLocalPlayerBowStore from "@/stores/useLocalPlayerBowStore";
import useLocalPlayerCombatStore from "@/stores/useLocalPlayerCombatStore";
import useCameraOrientationStore from "@/stores/useCameraOrientationStore";
import useCameraViewModeStore from "@/stores/useCameraViewModeStore";
import { playSoundEffect } from "@/game/audio/GameAudioPlayer";
import { getLocalBowDrawFraction, BOW_RELEASE_HOLD_MS } from "./bow-draw-state";

/**
 * How long the loosing clip (clips/bow-release.ts) overrides the arms for.
 * Must stay in sync with that clip's duration.
 */
export const BOW_RELEASE_ANIMATION_SECONDS: number = BOW_RELEASE_HOLD_MS / 1000;

export interface IBowDrawControllerOpts {
  uid: string;
  getConnection: () => GameServerConnection | null;
  /** The button went down with a bow but nothing to shoot. */
  onNoAmmo: (bow: BowDefinition) => void;
  now?: () => number;
}

export interface IBowDrawController {
  /**
   * The button went down: start drawing the equipped bow. False when the
   * equipped item is not a bow (the caller does something else with the
   * click) — true otherwise, even when it could not be drawn (no arrows).
   */
  begin: () => boolean;
  /** The button came up: loose the arrow (the server measures the draw). */
  release: () => void;
  /** Lower the bow without a shot. */
  cancel: () => void;
  /** Whether a bow is being drawn. */
  readonly drawing: boolean;
  /** Tear down (also lowers a drawn bow). */
  dispose: () => void;
}

/**
 * Hold-to-draw. The button going down with a bow equipped (and arrows in
 * the pockets) sends `startDrawingBow` — the server times the real draw from
 * that tick — and starts the local draw the animation, the bow's string and
 * the HUD's charge ring follow, stretched to this archer's draw time (their
 * Steady Draw skill included). Letting go sends `releaseBow` with the aim;
 * a draw long enough to loose plays the release clip and the twang, a
 * shorter one just lowers the bow (and the server spends no arrow either).
 *
 * While drawn, a frame loop watches for anything that should lower the bow
 * instead: switching hotbar slots (or the bow leaving its slot), a menu or
 * dialog opening, losing the pointer lock, dying.
 */
export function createBowDrawController({
  uid,
  getConnection,
  onNoAmmo,
  now = (): number => performance.now(),
}: IBowDrawControllerOpts): IBowDrawController {
  let frame: number | null = null;

  function drawing(): boolean {
    return useLocalPlayerBowStore.getState().draw !== null;
  }

  function mayKeepDrawing(): boolean {
    const draw = useLocalPlayerBowStore.getState().draw;
    if (!draw) {
      return false;
    }
    const inventory = useInventoryStore.getState();
    if (inventory.selectedSlotIndex !== draw.inventory_slot) {
      return false;
    }
    const held = inventory.slots[draw.inventory_slot] ?? null;
    if (!held || getBowForItemType(held.item_type_id)?.bow_id !== draw.bow_id) {
      return false;
    }
    if (
      !usePointerLockStore.getState().locked ||
      useGameMenuOpenStore.getState().open ||
      useInventoryOpenStore.getState().open ||
      useSkillsOpenStore.getState().open
    ) {
      return false;
    }
    const playerState = usePlayerStatesStore.getState().player_states[uid];
    return !(playerState && playerState.health <= 0);
  }

  function stopWatching(): void {
    if (frame !== null) {
      cancelAnimationFrame(frame);
      frame = null;
    }
  }

  function watch(): void {
    frame = null;
    if (!drawing()) {
      return;
    }
    if (!mayKeepDrawing()) {
      cancel();
      return;
    }
    frame = requestAnimationFrame(watch);
  }

  function sendRelease(fire: boolean): void {
    const { yaw, pitchByMode } = useCameraOrientationStore.getState();
    const mode = useCameraViewModeStore.getState().mode;
    getConnection()?.releaseBow({
      type: "releaseBow",
      uid,
      fire,
      yaw,
      pitch: pitchByMode[mode],
      timestamp: Date.now(),
    });
  }

  function cancel(): void {
    stopWatching();
    if (!drawing()) {
      return;
    }
    sendRelease(false);
    useLocalPlayerBowStore.getState().endDraw(false);
    useLocalPlayerCombatStore.getState().clearAction();
  }

  return {
    get drawing(): boolean {
      return drawing();
    },
    begin: (): boolean => {
      const inventory = useInventoryStore.getState();
      const slot: number = inventory.selectedSlotIndex;
      const held = inventory.slots[slot] ?? null;
      const bow: BowDefinition | null = held
        ? getBowForItemType(held.item_type_id)
        : null;
      if (!bow) {
        return false;
      }
      const connection = getConnection();
      if (drawing() || !connection) {
        return true;
      }
      if (countItemsOfType(inventory.slots, bow.ammo_item_type_id) <= 0) {
        onNoAmmo(bow);
        return true;
      }
      const draw_seconds: number = getBowDrawSeconds(
        bow,
        resolveArcheryModifiers(useSkillsStore.getState().skills),
      );
      useLocalPlayerBowStore.getState().startDraw({
        bow_id: bow.bow_id,
        inventory_slot: slot,
        started_at_ms: now(),
        draw_seconds,
      });
      // The draw clip is authored over one second: stretch it to this draw
      useLocalPlayerCombatStore
        .getState()
        .triggerAction("bow_drawing", Infinity, { playbackRate: 1 / draw_seconds });
      playSoundEffect("bow_draw");
      connection.startDrawingBow({
        type: "startDrawingBow",
        uid,
        inventory_slot: slot,
        timestamp: Date.now(),
      });
      stopWatching();
      frame = requestAnimationFrame(watch);
      return true;
    },
    release: (): void => {
      stopWatching();
      const draw = useLocalPlayerBowStore.getState().draw;
      if (!draw) {
        return;
      }
      // The server measures the draw itself and decides; it is always asked
      // to fire, and a draw too short simply lowers the bow on both sides
      sendRelease(true);
      const loosed: boolean = canLooseAtDrawFraction(
        getLocalBowDrawFraction(draw, now()),
      );
      useLocalPlayerBowStore.getState().endDraw(loosed);
      if (loosed) {
        useLocalPlayerCombatStore
          .getState()
          .triggerAction("bow_release", BOW_RELEASE_ANIMATION_SECONDS * 1000);
        playSoundEffect("bow_release");
      } else {
        useLocalPlayerCombatStore.getState().clearAction();
      }
    },
    cancel,
    dispose: (): void => {
      cancel();
      stopWatching();
    },
  };
}

export default createBowDrawController;
