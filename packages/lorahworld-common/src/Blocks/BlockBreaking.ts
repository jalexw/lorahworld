// BlockBreaking.ts
//
// The server's record of a player mid-way through breaking a block. Breaking
// is not instant: a block's hardness (see BlockType.ts) is how long a bare
// hand needs, a tool's mining speed shortens it, and the game loop ticks the
// progress forward while the player keeps mining (see
// GameState/simulation/apply-block-edit.ts). This record is what carries
// that progress from one tick to the next.

import type { z as zod } from "zod";
import { createBlockCellPositionSchema } from "./Block";
import { HOTBAR_SLOT_COUNT } from "@/Inventory/InventoryCapacity";

export function createBlockBreakingStateSchema(z: typeof zod) {
  return z
    .object({
      /** The cell being broken. */
      position: createBlockCellPositionSchema(z),
      /**
       * The hotbar slot the player is mining with; the item in it (or its
       * absence — a bare hand) decides how fast the progress advances, and
       * is re-read every tick so a swap mid-break counts from then on.
       */
      inventory_slot: z.number().int().min(0).max(HOTBAR_SLOT_COUNT - 1),
      /** Ticks of mining already banked towards breaking the block. */
      progress_ticks: z.number().int().nonnegative(),
    })
    .required({ position: true, inventory_slot: true, progress_ticks: true })
    .strict();
}

export type BlockBreakingState = zod.infer<
  ReturnType<typeof createBlockBreakingStateSchema>
>;
