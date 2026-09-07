import type { IGameStateBuilder } from "@/GameState/IGameStateBuilder";
import type { BlockCellPosition } from "@/Blocks/Block";
import { getWorldBlock } from "@/Blocks/WorldBlockData";

/**
 * Test helper: break a block the way a player holding the mouse button does
 * — start the break, then tick the breaking simulation until the block is
 * gone (or `max_ticks` have passed, in which case the block is still there
 * and the test can assert on that). Returns how many ticks of mining it took.
 */
export function mineBlock(
  builder: IGameStateBuilder,
  uid: string,
  position: BlockCellPosition,
  inventory_slot: number = 0,
  max_ticks: number = 10_000,
): number {
  builder.applyStartBreakingBlock({
    type: "startBreakingBlock",
    uid,
    position,
    inventory_slot,
    timestamp: Date.now(),
  });
  let ticks = 0;
  while (
    getWorldBlock(builder.exportState().blocks, position) &&
    ticks < max_ticks
  ) {
    builder.advanceBlockBreaking();
    ticks++;
  }
  return ticks;
}

export default mineBlock;
