"use client";

import { useEffect } from "react";
import { blockCellKey } from "@lorahworld/common/Blocks";
import useActiveUserUid from "@/hooks/useActiveUserUid";
import useChestDialogStore from "@/stores/useChestDialogStore";
import useBlocksStore from "@/stores/useBlocksStore";
import usePlayerMovementsStore from "@/stores/usePlayerMovementsStore";
import usePlayerStatesStore from "@/stores/usePlayerStatesStore";
import { shouldChestDialogStayOpen } from "@/game/chests/chest-dialog-rules";

/** How often an open chest dialog re-checks that it may stay open. */
const CHEST_DIALOG_CHECK_INTERVAL_MS = 150 as const satisfies number;

/**
 * Closes the chest dialog by itself once it no longer makes sense (see
 * `shouldChestDialogStayOpen`): the chest is broken, the local player is
 * knocked out of reach, or dies. The positions and the player's state
 * change every frame or tick, so an open dialog polls a few times a second
 * rather than re-rendering on each. Leaving the game (unmounting the HUD)
 * closes it too, so the next join starts with it closed.
 */
export default function useChestDialogAutoClose(): void {
  const uid: string = useActiveUserUid();
  const cell = useChestDialogStore((state) => state.cell);

  useEffect(() => {
    if (!cell) {
      return;
    }
    const check = (): void => {
      const playerState = usePlayerStatesStore.getState().player_states[uid];
      const stay: boolean = shouldChestDialogStayOpen({
        cell,
        block: useBlocksStore.getState().block_map[blockCellKey(...cell)],
        position: usePlayerMovementsStore.getState().player_positions[uid]?.position ?? null,
        dead: playerState !== undefined && playerState.health <= 0,
      });
      if (!stay) {
        useChestDialogStore.getState().closeChest();
      }
    };
    check();
    const interval = setInterval(check, CHEST_DIALOG_CHECK_INTERVAL_MS);
    return (): void => {
      clearInterval(interval);
    };
  }, [cell, uid]);

  useEffect(() => {
    return (): void => {
      useChestDialogStore.getState().closeChest();
    };
  }, []);
}
