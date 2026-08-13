"use client";

import { useEffect } from "react";
import {
  getItemTypeDefinition,
  type IInventoryItem,
  type ItemUseAction,
} from "@lorahworld/common/Inventory";
import {
  getSpellDefinition,
  MELEE_ATTACK_COOLDOWN_SECONDS,
  type SpellDefinition,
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
import { playSoundEffect } from "@/game/audio/GameAudioPlayer";

/**
 * How long each combat action clip overrides the movement animation for.
 * Must stay in sync with the durations authored in clips/attacking.ts and
 * clips/casting.ts.
 */
const MELEE_ACTION_ANIMATION_SECONDS = 0.35;
const CAST_ACTION_ANIMATION_SECONDS = 0.45;

/**
 * Left click uses the equipped hotbar item, doing whatever that item type
 * declares as its {@link ItemUseAction}: swinging it as a melee weapon, or
 * casting the spell it is a focus for along the camera's aim. Clicks only
 * count while the pointer is locked (the first click on the canvas acquires
 * the lock instead) and the menu is closed. Cooldowns and mana are enforced
 * server-side; the local gates here just avoid spamming doomed requests and
 * keep the action animations honest.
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
      const useAction: ItemUseAction | undefined = getItemTypeDefinition(
        equipped.item_type_id,
      ).use_action;
      if (!useAction) {
        return;
      }

      const now: number = performance.now();
      const { yaw, pitchByMode } = useCameraOrientationStore.getState();

      switch (useAction.kind) {
        case "melee": {
          if (now < meleeReadyAtMs) {
            return;
          }
          meleeReadyAtMs = now + MELEE_ATTACK_COOLDOWN_SECONDS * 1000;
          useLocalPlayerCombatStore
            .getState()
            .triggerAction("attacking", MELEE_ACTION_ANIMATION_SECONDS * 1000);
          playSoundEffect("melee_attack");
          connection.meleeAttack({
            type: "meleeAttack",
            uid,
            yaw,
            timestamp: Date.now(),
          });
          return;
        }

        case "spell": {
          if (now < castReadyAtMs) {
            return;
          }
          const spell: SpellDefinition = getSpellDefinition(
            useAction.spell_id,
          );
          // Skip casts the server would refuse anyway for lack of mana
          if (playerState && playerState.mana < spell.mana_cost) {
            return;
          }
          castReadyAtMs = now + spell.cooldown_seconds * 1000;
          const mode = useCameraViewModeStore.getState().mode;
          useLocalPlayerCombatStore
            .getState()
            .triggerAction("casting", CAST_ACTION_ANIMATION_SECONDS * 1000);
          playSoundEffect("cast_spell");
          connection.castSpell({
            type: "castSpell",
            uid,
            spell_id: spell.spell_id,
            yaw,
            pitch: pitchByMode[mode],
            timestamp: Date.now(),
          });
          return;
        }

        default: {
          const _exhaustive: never = useAction;
          void _exhaustive;
        }
      }
    }

    window.addEventListener("mousedown", onMouseDown);
    return function unsubscribe(): void {
      window.removeEventListener("mousedown", onMouseDown);
    };
  }, [connectionRef, uid]);
}
