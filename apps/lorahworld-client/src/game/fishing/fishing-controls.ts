"use client";

// fishing-controls.ts
//
// The right click's fishing half (see @lorahworld/common/Fishing): with a
// fishing rod in hand, cast at the water the crosshair rests on — the cast
// animation and its swish play at once, the float flies out when the
// server says — or, with a line out, reel it in (landing whatever bites).
// A cast the server would refuse is not sent; the HUD's hint already says
// why (`fishing-hint.ts`), and a click on one says so in a toast.

import type GameServerConnection from "@/lib/GameServerConnection";
import { FISHING_CAST_REFUSAL_MESSAGES } from "@lorahworld/common/Fishing";
import { playSoundEffect } from "@/game/audio/GameAudioPlayer";
import useLocalPlayerCombatStore from "@/stores/useLocalPlayerCombatStore";
import useLocalPlayerSwimStore from "@/stores/useLocalPlayerSwimStore";
import { getFishingLineView } from "@/stores/useFishingLinesStore";
import type { TNotify } from "@/game/world/blocks/portal-placement";
import { aimFishingCast } from "./fishing-aim";

/** How long the cast animation plays: the `fishing_cast` clip's duration. */
export const FISHING_CAST_ANIMATION_SECONDS = 0.6 as const satisfies number;

/** How long the reel animation plays: the `fishing_reel` clip's duration. */
export const FISHING_REEL_ANIMATION_SECONDS = 0.45 as const satisfies number;

/** Clicks closer together than this are one (a double click never casts and reels). */
const FISHING_CLICK_COOLDOWN_MS = 350;

/** How often, at most, a refused cast says why. */
const FISHING_REFUSAL_TOAST_INTERVAL_MS = 3000;

export interface IFishingControls {
  /** A right click with the rod in `inventory_slot`. */
  use: (inventory_slot: number) => void;
}

export function createFishingControls(opts: {
  uid: string;
  getConnection: () => GameServerConnection | null;
  notify: TNotify;
}): IFishingControls {
  let readyAtMs = 0;
  let refusalToastReadyAtMs = 0;

  function refuse(description: string): void {
    const now = performance.now();
    if (now < refusalToastReadyAtMs) {
      return;
    }
    refusalToastReadyAtMs = now + FISHING_REFUSAL_TOAST_INTERVAL_MS;
    opts.notify({ title: "Can't cast here", description });
  }

  return {
    use(inventory_slot: number): void {
      const now = performance.now();
      const connection = opts.getConnection();
      if (now < readyAtMs || !connection) {
        return;
      }
      readyAtMs = now + FISHING_CLICK_COOLDOWN_MS;
      const combat = useLocalPlayerCombatStore.getState();
      if (getFishingLineView(opts.uid)) {
        combat.triggerAction("fishing_reel", FISHING_REEL_ANIMATION_SECONDS * 1000);
        playSoundEffect("fishing_reel");
        connection.reelFishingLine({ type: "reelFishingLine", uid: opts.uid, timestamp: Date.now() });
        return;
      }
      if (useLocalPlayerSwimStore.getState().swimming) {
        refuse("Get out of the water to fish.");
        return;
      }
      const aim = aimFishingCast(opts.uid);
      if (!aim) {
        return;
      }
      if (!aim.ok) {
        refuse(`${FISHING_CAST_REFUSAL_MESSAGES[aim.reason]}.`);
        return;
      }
      combat.triggerAction("fishing_cast", FISHING_CAST_ANIMATION_SECONDS * 1000);
      playSoundEffect("fishing_cast");
      connection.castFishingLine({
        type: "castFishingLine",
        uid: opts.uid,
        inventory_slot,
        target: aim.float_position,
        timestamp: Date.now(),
      });
    },
  };
}
