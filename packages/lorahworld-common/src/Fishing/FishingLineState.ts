// FishingLineState.ts
//
// A line out in the water: in the game state (`state.fishing_lines`, uid
// → line, see `@/GameState/simulation/fishing`), and the part of it every
// client in the world is told (`fishingLineUpdated`) — never when the next
// fish will bite, only that one is biting now.

import type { z as zod } from "zod";
import { HOTBAR_SLOT_COUNT } from "@/Inventory/InventoryCapacity";

function createVector3Schema(z: typeof zod) {
  return z.tuple([z.number().finite(), z.number().finite(), z.number().finite()]);
}

/** A line as the server keeps it. */
export function createFishingLineStateSchema(z: typeof zod) {
  const tick = z.number().int().nonnegative();
  return z
    .object({
      /** The hotbar slot of the rod it was cast with. */
      inventory_slot: z.number().int().min(0).max(HOTBAR_SLOT_COUNT - 1),
      /** Where the line left the rod's tip. */
      cast_from: createVector3Schema(z),
      /** Where the float lies on the water. */
      float_position: createVector3Schema(z),
      cast_tick: tick,
      /** When the float lands on the water. */
      lands_tick: tick,
      /** When the next fish bites. */
      bite_tick: tick,
      /** While a fish bites: when it lets go. */
      bite_ends_tick: tick.optional(),
    })
    .strict();
}

export type FishingLineState = zod.infer<ReturnType<typeof createFishingLineStateSchema>>;

/** A line as every client in the world sees it. */
export function createFishingLineSnapshotSchema(z: typeof zod) {
  const tick = z.number().int().nonnegative();
  return z
    .object({
      cast_from: createVector3Schema(z),
      float_position: createVector3Schema(z),
      cast_tick: tick,
      lands_tick: tick,
      /** Whether a fish is biting (the float pulled under). */
      biting: z.boolean(),
    })
    .strict();
}

export type FishingLineSnapshot = zod.infer<ReturnType<typeof createFishingLineSnapshotSchema>>;

export function snapshotFishingLine(line: FishingLineState): FishingLineSnapshot {
  return {
    cast_from: [line.cast_from[0], line.cast_from[1], line.cast_from[2]],
    float_position: [line.float_position[0], line.float_position[1], line.float_position[2]],
    cast_tick: line.cast_tick,
    lands_tick: line.lands_tick,
    biting: line.bite_ends_tick !== undefined,
  };
}

/** Why a line changed (what `fishingLineUpdated` says happened). */
export const fishingLineUpdateReasons = [
  /** A line was cast. */
  "cast",
  /** A fish bit: the float is pulled under. */
  "bite",
  /** The biting fish let go before the angler reeled it in. */
  "escaped",
  /** The angler reeled in a biting fish (`catch` says what). */
  "caught",
  /** The angler reeled in with nothing on the hook. */
  "reeled",
  /** The angler went too far from the float: the line snapped. */
  "snapped",
  /** The line was dropped: the rod put away, the angler swimming, dead or gone. */
  "dropped",
  /** A line already out, told to someone arriving in the world. */
  "snapshot",
] as const satisfies readonly string[];

export type FishingLineUpdateReason = (typeof fishingLineUpdateReasons)[number];
