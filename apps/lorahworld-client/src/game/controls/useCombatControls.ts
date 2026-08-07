"use client";

import { useEffect } from "react";
import type { IInventoryItem } from "@lorahworld/common/Inventory";
import {
  FIREBALL_MANA_COST,
  FIREBALL_COOLDOWN_SECONDS,
  MELEE_ATTACK_COOLDOWN_SECONDS,
} from "@lorahworld/common/Combat";
import useGameServerConnectionRef from "@/game/hooks/useGameServerConnectionRef";
import useActiveUserUid from "@/hooks/useActiveUserUid";
import useInventoryStore from "@/stores/useInventoryStore";
import useCameraOrientationStore from "@/stores/useCameraOrientationStore";
import useCameraViewModeStore from "@/stores/useCameraViewModeStore";
import useGameMenuOpenStore from "@/stores/useGameMenuOpenStore";
import usePointerLockStore from "@/stores/usePointerLockStore";
import usePlayerStatesStore from "@/stores/usePlayerStatesStore";
import useLocalPlayerCombatStore from "@/stores/useLocalPlayerCombatStore";

/**
 * How long each combat action clip overrides the movement animation for.
 * Must stay in sync with the durations authored in clips/attacking.ts and
 * clips/casting.ts.
 */
const MELEE_ACTION_ANIMATION_SECONDS = 0.35;
const CAST_ACTION_ANIMATION_SECONDS = 0.45;

/**
 * Left click uses the equipped hotbar item: a tree stick swings a melee
 * attack, a fire staff casts a fireball along the camera's aim. Clicks only
 * count while the pointer is locked (the first click on the canvas acquires
 * the lock instead) and the menu is closed. Cooldowns are enforced
 * server-side; the local gate here just avoids spamming doomed requests and
 * keeps the swing animation honest.
 */
export default function useCombatControls(): void {
  const connectionRef = useGameServerConnectionRef();
  const uid: string = useActiveUserUid();

  useEffect(() => {
    // performance.now() timestamps before which each action is unavailable
    let meleeReadyAtMs: number = 0;
    let castReadyAtMs: number = 0;

    function onMouseDown(event: MouseEvent): void {
      if (event.button !== 0) {
        return;
      }
      // The first click acquires pointer lock; only locked clicks attack
      if (!usePointerLockStore.getState().locked) {
        return;
      }
      if (useGameMenuOpenStore.getState().open) {
        return;
      }
      const connection = connectionRef.current;
      if (!connection) {
        return;
      }
      // Dead players swing at nothing (undefined = no state broadcast yet)
      const playerState = usePlayerStatesStore.getState().player_states[uid];
      if (playerState && playerState.health <= 0) {
        return;
      }

      const inventory = useInventoryStore.getState();
      const equipped: IInventoryItem | null =
        inventory.slots[inventory.selectedSlotIndex] ?? null;
      if (!equipped) {
        return;
      }

      const now: number = performance.now();
      const { yaw, pitchByMode } = useCameraOrientationStore.getState();

      if (equipped.item_type_id === "tree_stick") {
        if (now < meleeReadyAtMs) {
          return;
        }
        meleeReadyAtMs = now + MELEE_ATTACK_COOLDOWN_SECONDS * 1000;
        useLocalPlayerCombatStore
          .getState()
          .triggerAction("attacking", MELEE_ACTION_ANIMATION_SECONDS * 1000);
        connection.meleeAttack({
          type: "meleeAttack",
          uid,
          yaw,
          timestamp: Date.now(),
        });
        return;
      }

      if (equipped.item_type_id === "fire_staff") {
        if (now < castReadyAtMs) {
          return;
        }
        // Skip casts the server would refuse anyway for lack of mana
        if (playerState && playerState.mana < FIREBALL_MANA_COST) {
          return;
        }
        castReadyAtMs = now + FIREBALL_COOLDOWN_SECONDS * 1000;
        const mode = useCameraViewModeStore.getState().mode;
        useLocalPlayerCombatStore
          .getState()
          .triggerAction("casting", CAST_ACTION_ANIMATION_SECONDS * 1000);
        connection.castFireball({
          type: "castFireball",
          uid,
          yaw,
          pitch: pitchByMode[mode],
          timestamp: Date.now(),
        });
        return;
      }
    }

    window.addEventListener("mousedown", onMouseDown);
    return function unsubscribe(): void {
      window.removeEventListener("mousedown", onMouseDown);
    };
  }, [connectionRef, uid]);
}
