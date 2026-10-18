"use client";

import {
  blockCellKey,
  isBlockTypeUnbreakable,
  type BlockCellPosition,
} from "@lorahworld/common/Blocks";
import {
  getBlockBreakSeconds,
  type ItemTypeId,
} from "@lorahworld/common/Inventory";
import type GameServerConnection from "@/lib/GameServerConnection";
import computeAimedWorldTarget from "@/game/world/blocks/aimed-block-target";
import useBlocksStore, {
  getBlockAtCell,
  hasPendingBlockBreak,
  isPendingBlockEditAtCell,
} from "@/stores/useBlocksStore";
import { blockAtCell } from "@/stores/block-chunks";
import useBlockBreakingStore from "@/stores/useBlockBreakingStore";
import { blockLeftBehindWhenBroken } from "@/game/farming/farm-right-click";
import useInventoryStore from "@/stores/useInventoryStore";
import { isAimEngaged } from "@/game/controls/aim-engaged";
import useGameMenuOpenStore from "@/stores/useGameMenuOpenStore";
import { isMenuDialogOpen } from "@/stores/menu-dialogs";
import usePlayerStatesStore from "@/stores/usePlayerStatesStore";
import { isWorldBuildingEnabled } from "@/stores/useWorldBuildingStore";

/**
 * How often the arm swings (and the knock sounds) while the button is held
 * on a block: the melee clip's length, so one swing follows another.
 */
export const MINING_SWING_INTERVAL_MS = 350 as const satisfies number;

export interface IBlockMiningControllerOpts {
  uid: string;
  getConnection: () => GameServerConnection | null;
  /** Called once per mining swing: play the arm animation and the knock. */
  onSwing: () => void;
  /**
   * Whether the item in the equipped slot may mine at all right now (a
   * weapon that is not a tool never does — its left click swings instead);
   * re-checked every frame, since the hotbar can change mid-hold.
   */
  canMineWith: (item_type_id: ItemTypeId | null) => boolean;
  now?: () => number;
}

export interface IBlockMiningController {
  /** The button went down: start mining whatever the crosshair is on. */
  begin: () => void;
  /** The button came up: abandon the current break. */
  end: () => void;
  /** Whether the button is currently held for mining. */
  readonly held: boolean;
  /** Tear down (also ends any mining in progress). */
  dispose: () => void;
}

interface ICurrentBreak {
  cell: BlockCellPosition;
  key: string;
  slot: number;
  item: ItemTypeId | null;
  startedAtMs: number;
  durationMs: number;
  nextSwingAtMs: number;
}

/**
 * Hold-to-mine, Minecraft-style. While the button is held the controller
 * runs a frame loop that keeps the player's break pointed at whatever block
 * the crosshair covers:
 *
 * - aiming at a new block (or changing the equipped slot) sends a
 *   `startBreakingBlock` for it and starts the local crack animation, paced
 *   by the same break time the server will enforce for that block and item;
 * - looking away, opening a menu, losing the pointer lock, dying or letting
 *   go sends a `stopBreakingBlock` and clears the cracks;
 * - when the local timer runs out the block is removed optimistically (the
 *   server's blockBroken, a moment behind, settles it — or the pending edit
 *   rolls back if the server disagreed), and the loop moves on to the next
 *   block under the crosshair as soon as that confirmation lands.
 *
 * Waiting for the confirmation before the next start matters: the server
 * breaks one block per player at a time, and a start arriving before the
 * previous break completed would replace it.
 */
export function createBlockMiningController({
  uid,
  getConnection,
  onSwing,
  canMineWith,
  now = (): number => performance.now(),
}: IBlockMiningControllerOpts): IBlockMiningController {
  let held: boolean = false;
  let current: ICurrentBreak | null = null;
  /** A start has been sent since the last stop: the server may be mid-break. */
  let serverMayBeBreaking: boolean = false;
  let frame: number | null = null;

  function sendStop(): void {
    if (!serverMayBeBreaking) {
      return;
    }
    serverMayBeBreaking = false;
    getConnection()?.stopBreakingBlock({
      type: "stopBreakingBlock",
      uid,
      timestamp: Date.now(),
    });
  }

  /** Drop the current break locally and tell the server, if it knew. */
  function cancelCurrent(): void {
    if (current) {
      useBlockBreakingStore.getState().stopBreaking(uid);
      current = null;
    }
    sendStop();
  }

  function equippedItem(): { slot: number; item: ItemTypeId | null } {
    const inventory = useInventoryStore.getState();
    const slot: number = inventory.selectedSlotIndex;
    return { slot, item: inventory.slots[slot]?.item_type_id ?? null };
  }

  function mayMineNow(): boolean {
    // The pointer lock, or the touch controls (aim-engaged.ts)
    if (!isAimEngaged()) {
      return false;
    }
    if (useGameMenuOpenStore.getState().open) {
      return false;
    }
    // The inventory, the skills, the map or an open chest (menu-dialogs.ts)
    if (isMenuDialogOpen()) {
      return false;
    }
    const playerState = usePlayerStatesStore.getState().player_states[uid];
    if (playerState && playerState.health <= 0) {
      return false;
    }
    return true;
  }

  function startOn(cell: BlockCellPosition, slot: number, item: ItemTypeId | null, t: number): void {
    const block = getBlockAtCell(...cell);
    // Nothing breaks a rift, nor anything in a world that disallows
    // building (a dungeon's walls): no cracks, no swing
    if (!block || isBlockTypeUnbreakable(block.block_type) || !isWorldBuildingEnabled()) {
      return;
    }
    const durationMs: number = getBlockBreakSeconds(block.block_type, item) * 1000;
    current = {
      cell: [cell[0], cell[1], cell[2]],
      key: blockCellKey(...cell),
      slot,
      item,
      startedAtMs: t,
      durationMs,
      nextSwingAtMs: t,
    };
    useBlockBreakingStore.getState().startBreaking(uid, cell, durationMs, t);
    serverMayBeBreaking = true;
    getConnection()?.startBreakingBlock({
      type: "startBreakingBlock",
      uid,
      position: current.cell,
      inventory_slot: slot,
      timestamp: Date.now(),
    });
  }

  function tick(): void {
    frame = null;
    if (!held) {
      return;
    }
    const t: number = now();
    if (!mayMineNow() || !getConnection()) {
      cancelCurrent();
      scheduleFrame();
      return;
    }
    const { slot, item } = equippedItem();
    const target = computeAimedWorldTarget(uid);
    const aimedCell: BlockCellPosition | null =
      target?.kind === "block" ? target.cell : null;
    const aimedKey: string | null = aimedCell ? blockCellKey(...aimedCell) : null;

    // Looked away, or swapped hands: the break in progress is abandoned
    if (
      current &&
      (aimedKey !== current.key || slot !== current.slot || item !== current.item)
    ) {
      cancelCurrent();
    }

    if (!current && aimedCell && canMineWith(item)) {
      // A cell whose own edit is still in flight cannot be edited again yet,
      // and the previous break must be confirmed before the next starts
      if (!isPendingBlockEditAtCell(...aimedCell) && !hasPendingBlockBreak()) {
        startOn(aimedCell, slot, item, t);
      }
    }

    if (current) {
      if (t >= current.nextSwingAtMs) {
        current.nextSwingAtMs = t + MINING_SWING_INTERVAL_MS;
        onSwing();
      }
      if (t - current.startedAtMs >= current.durationMs) {
        // Time's up: take the block down now; the server's blockBroken is
        // moments behind and settles the pending edit (the cracks go with
        // the block, so they never outlive it). A crop leaves its soil.
        const blocks = useBlocksStore.getState();
        const broken = blockAtCell(blocks.block_chunks, ...current.cell);
        blocks.optimisticBreakBlock(
          current.cell,
          undefined,
          broken ? (blockLeftBehindWhenBroken(broken) ?? undefined) : undefined,
        );
        useBlockBreakingStore.getState().stopBreaking(uid);
        current = null;
      }
    }
    scheduleFrame();
  }

  function scheduleFrame(): void {
    if (frame === null && held) {
      frame = requestAnimationFrame(tick);
    }
  }

  return {
    get held(): boolean {
      return held;
    },
    begin: (): void => {
      if (held) {
        return;
      }
      held = true;
      tick();
    },
    end: (): void => {
      if (!held) {
        return;
      }
      held = false;
      if (frame !== null) {
        cancelAnimationFrame(frame);
        frame = null;
      }
      cancelCurrent();
    },
    dispose: (): void => {
      held = false;
      if (frame !== null) {
        cancelAnimationFrame(frame);
        frame = null;
      }
      cancelCurrent();
    },
  };
}

export default createBlockMiningController;
