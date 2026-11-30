"use client";

import { useEffect, useState, type ReactNode } from "react";
import useActiveUserUid from "@/hooks/useActiveUserUid";
import usePlayerGameMode from "@/game/hooks/usePlayerGameMode";
import { useAimEngaged } from "@/game/controls/aim-engaged";
import { getBlockAtCell } from "@/stores/useBlocksStore";
import computeAimedWorldTarget from "@/game/world/blocks/aimed-block-target";
import { describeChestTarget, type IChestTargetHint } from "@/game/chests/chest-right-click";
import { describeCraftingStationTarget } from "@/game/crafting/station-right-click";
import { findAimedNpc } from "@/game/npcs/npc-controls";
import { describeNpcTarget } from "@/game/npcs/npc-target-hint";
import { describeBedTarget } from "@/game/beds/bed-right-click";
import { findAimedShearableMob } from "@/game/shearing/shear-controls";
import { describeShearTarget } from "@/game/shearing/shear-target-hint";
import useSpawnPointStore from "@/stores/useSpawnPointStore";
import useInventoryStore from "@/stores/useInventoryStore";
import { getItemTypeDefinition } from "@lorahworld/common/Inventory";
import useTouchControlsStore from "@/stores/useTouchControlsStore";
import useActiveGamepadFamily from "@/game/controls/gamepad/useActiveGamepadFamily";
import { gamepadUsePrompt } from "@/game/controls/gamepad/gamepad-wording";

/** Whether the local player holds shears. */
function holdsShears(): boolean {
  const { slots, selectedSlotIndex } = useInventoryStore.getState();
  const held = slots[selectedSlotIndex];
  return held ? getItemTypeDefinition(held.item_type_id).use_action?.kind === "shear" : false;
}

/** How often the aim is re-read for the hint: plenty for a label. */
const CHEST_TARGET_HINT_INTERVAL_MS = 150 as const satisfies number;

/**
 * Under the crosshair, while it rests on a chest within reach: its name and
 * "Right click to open" (see chest-right-click.ts) — or on a crafting
 * station, "Right click to craft" (see `game/crafting/station-right-click.ts`),
 * or on a bed, "Right click to set your spawn point" (`game/beds/`), or —
 * shears in hand — on a woolly sheep, "Right click to shear"
 * (`game/shearing/`), or on an NPC, their name and "Right click to talk" (`game/npcs/`, which
 * a right click on them does first) — the use button's name instead
 * while a gamepad plays. Polled like the farming hint, re-rendering only
 * when the aimed chest or station comes or goes.
 */
export default function ChestTargetHint(): ReactNode {
  const uid: string = useActiveUserUid();
  const locked: boolean = useAimEngaged();
  // A spectator opens and harvests nothing, so is offered nothing
  const interacts: boolean = usePlayerGameMode(uid).interacts;
  const [hint, setHint] = useState<IChestTargetHint | null>(null);
  const touch: boolean = useTouchControlsStore((state) => state.enabled);
  const gamepad = useActiveGamepadFamily();

  useEffect(() => {
    if (!locked) {
      setHint(null);
      return;
    }
    let current: IChestTargetHint | null = null;
    const poll = (): void => {
      const target = computeAimedWorldTarget(uid);
      const block =
        target?.kind === "block"
          ? getBlockAtCell(...target.cell)
          : undefined;
      const npc = findAimedNpc(uid);
      // A woolly sheep is offered to the shears in hand
      const sheep = holdsShears() ? findAimedShearableMob(uid) : null;
      const next = npc
        ? describeNpcTarget(npc.npc_type_id, touch)
        : (describeChestTarget(block) ??
          describeCraftingStationTarget(block) ??
          describeBedTarget(block, useSpawnPointStore.getState().position, touch) ??
          (sheep ? describeShearTarget(sheep.mob_type_id, touch) : null));
      if (current?.title !== next?.title || current?.action !== next?.action) {
        current = next;
        setHint(next);
      }
    };
    const interval = setInterval(poll, CHEST_TARGET_HINT_INTERVAL_MS);
    return (): void => {
      clearInterval(interval);
    };
  }, [locked, uid, touch]);

  if (!locked || !hint || !interacts) {
    return null;
  }
  return (
    <div
      aria-live="polite"
      className="pointer-events-none absolute left-1/2 top-1/2 mt-6 -translate-x-1/2 select-none text-center text-xs text-white [text-shadow:0_1px_2px_rgba(0,0,0,0.9)]"
    >
      <div className="font-semibold">{hint.title}</div>
      <div className="text-amber-200">{gamepad ? gamepadUsePrompt(hint.action, gamepad) : hint.action}</div>
    </div>
  );
}
