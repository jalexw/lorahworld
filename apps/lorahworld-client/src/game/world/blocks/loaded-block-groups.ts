// loaded-block-groups.ts
//
// The loaded blocks' instance groups (`block-instance-groups.ts`), each
// chunk grouped once per chunk record — what BlocksRenderer draws.

import type { TBlockChunks } from "@/stores/block-chunks";
import { createPerChunkDerivation } from "@/stores/block-chunks";
import {
  groupBlocksForInstancing,
  groupChunkForInstancing,
  type IBlockInstanceGroup,
} from "./block-instance-groups";

const groupChunks = createPerChunkDerivation((chunk) => groupChunkForInstancing(chunk.values()));

export function groupLoadedBlocksForInstancing(
  block_chunks: TBlockChunks,
  previous: readonly IBlockInstanceGroup[] = [],
): IBlockInstanceGroup[] {
  return groupBlocksForInstancing(groupChunks(block_chunks), previous);
}

export default groupLoadedBlocksForInstancing;
