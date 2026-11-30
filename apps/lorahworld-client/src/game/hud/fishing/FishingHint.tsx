"use client";

import { useEffect, useState, type ReactNode } from "react";
import { getItemTypeDefinition } from "@lorahworld/common/Inventory";
import useActiveUserUid from "@/hooks/useActiveUserUid";
import usePlayerGameMode from "@/game/hooks/usePlayerGameMode";
import { useAimEngaged } from "@/game/controls/aim-engaged";
import useInventoryStore from "@/stores/useInventoryStore";
import useTouchControlsStore from "@/stores/useTouchControlsStore";
import useLocalPlayerSwimStore from "@/stores/useLocalPlayerSwimStore";
import useFishingLinesStore, { getFishingLineView } from "@/stores/useFishingLinesStore";
import useActiveGamepadFamily from "@/game/controls/gamepad/useActiveGamepadFamily";
import { gamepadUsePrompt } from "@/game/controls/gamepad/gamepad-wording";
import { aimFishingCast } from "@/game/fishing/fishing-aim";
import { describeFishingHint, type IFishingHint } from "@/game/fishing/fishing-hint";

/** How often the aim is re-read for the hint (the line's own changes are followed at once). */
const FISHING_HINT_INTERVAL_MS = 100 as const satisfies number;

/** Whether the local player holds a fishing rod. */
function holdsFishingRod(): boolean {
  const { slots, selectedSlotIndex } = useInventoryStore.getState();
  const held = slots[selectedSlotIndex];
  return held ? getItemTypeDefinition(held.item_type_id).use_action?.kind === "fish" : false;
}

/**
 * Under the crosshair while a fishing rod is in hand (see
 * `game/fishing/fishing-hint.ts`): "Right click to cast" over open water
 * in reach — or why a cast cannot land where it is aimed —, "Right click to
 * reel in" with a line out, and, big and bright while a fish bites, "A
 * bite! Right click to reel it in!" — the use button's name instead while
 * a gamepad plays. The aim is polled, the line followed as it changes;
 * re-rendering only when what it says changes.
 */
export default function FishingHint(): ReactNode {
  const uid: string = useActiveUserUid();
  const locked: boolean = useAimEngaged();
  const interacts: boolean = usePlayerGameMode(uid).interacts;
  const touch: boolean = useTouchControlsStore((state) => state.enabled);
  const gamepad = useActiveGamepadFamily();
  const [hint, setHint] = useState<IFishingHint | null>(null);

  useEffect(() => {
    if (!locked) {
      setHint(null);
      return;
    }
    let current: IFishingHint | null = null;
    const poll = (): void => {
      const view = holdsFishingRod() ? getFishingLineView(uid) : null;
      const next: IFishingHint | null = holdsFishingRod()
        ? describeFishingHint({
            line: view ? { biting: view.line.biting } : null,
            aim: view ? null : aimFishingCast(uid),
            swimming: useLocalPlayerSwimStore.getState().swimming,
            touch,
          })
        : null;
      if (current?.action !== next?.action || current?.title !== next?.title) {
        current = next;
        setHint(next);
      }
    };
    poll();
    const interval = setInterval(poll, FISHING_HINT_INTERVAL_MS);
    // A bite, a catch or a lost line is said at once, not at the next poll:
    // the bite's window is short
    const unsubscribe = useFishingLinesStore.subscribe(poll);
    return (): void => {
      clearInterval(interval);
      unsubscribe();
    };
  }, [locked, uid, touch]);

  if (!locked || !hint || !interacts) {
    return null;
  }
  const action: string =
    gamepad && hint.tone !== "refusal" ? gamepadUsePrompt(hint.action, gamepad) : hint.action;
  if (hint.tone === "bite") {
    return (
      <div
        aria-live="assertive"
        className="pointer-events-none absolute left-1/2 top-1/2 mt-6 -translate-x-1/2 select-none text-center text-white [text-shadow:0_1px_3px_rgba(0,0,0,0.95)]"
      >
        <div className="animate-pulse font-display text-lg font-bold text-amber-300">{hint.title}</div>
        <div className="text-sm font-semibold text-amber-100">{action}</div>
      </div>
    );
  }
  return (
    <div
      aria-live="polite"
      className="pointer-events-none absolute left-1/2 top-1/2 mt-6 -translate-x-1/2 select-none text-center text-xs text-white [text-shadow:0_1px_2px_rgba(0,0,0,0.9)]"
    >
      <div className="font-semibold">{hint.title}</div>
      <div className={hint.tone === "refusal" ? "text-white/70" : "text-amber-200"}>{action}</div>
    </div>
  );
}
