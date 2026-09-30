"use client";

import { useEffect, useState, type ReactNode } from "react";
import { blockCellKey } from "@lorahworld/common/Blocks";
import { getItemTypeDefinition } from "@lorahworld/common/Inventory";
import useActiveUserUid from "@/hooks/useActiveUserUid";
import usePointerLockStore from "@/stores/usePointerLockStore";
import useBlocksStore from "@/stores/useBlocksStore";
import useInventoryStore from "@/stores/useInventoryStore";
import computeAimedWorldTarget from "@/game/world/blocks/aimed-block-target";
import {
  describeFarmTarget,
  isSameFarmTargetHint,
  type IFarmTargetHint,
} from "./farm-target-hint";

/** How often the aim is re-read for the hint: plenty for a label. */
const FARM_TARGET_HINT_INTERVAL_MS = 150 as const satisfies number;

/**
 * Under the crosshair, while it rests on a crop, a bee hive or tilled soil:
 * what it is, how far it has grown, and — once it is ripe or full — the
 * harvest a right click makes (see farm-target-hint.ts). The aim is polled
 * a few times a second and the label re-renders only when it changes.
 */
export default function FarmTargetHint(): ReactNode {
  const uid: string = useActiveUserUid();
  const locked = usePointerLockStore((state) => state.locked);
  const [hint, setHint] = useState<IFarmTargetHint | null>(null);

  useEffect(() => {
    if (!locked) {
      setHint(null);
      return;
    }
    let current: IFarmTargetHint | null = null;
    const poll = (): void => {
      const target = computeAimedWorldTarget(uid);
      const block =
        target?.kind === "block"
          ? useBlocksStore.getState().block_map[blockCellKey(...target.cell)]
          : undefined;
      const inventory = useInventoryStore.getState();
      const held = inventory.slots[inventory.selectedSlotIndex] ?? null;
      const next = describeFarmTarget(
        block,
        held ? getItemTypeDefinition(held.item_type_id).use_action : undefined,
      );
      if (!isSameFarmTargetHint(current, next)) {
        current = next;
        setHint(next);
      }
    };
    const interval = setInterval(poll, FARM_TARGET_HINT_INTERVAL_MS);
    return (): void => {
      clearInterval(interval);
    };
  }, [locked, uid]);

  if (!locked || !hint) {
    return null;
  }
  return (
    <div
      aria-live="polite"
      className="pointer-events-none absolute left-1/2 top-1/2 mt-6 -translate-x-1/2 select-none text-center text-xs text-white [text-shadow:0_1px_2px_rgba(0,0,0,0.9)]"
    >
      <div className="font-semibold">{hint.title}</div>
      <div className={hint.ready ? "text-amber-300" : "text-white/80"}>{hint.detail}</div>
      {hint.action && <div className="text-amber-200">{hint.action}</div>}
    </div>
  );
}
