// map-editor-block-edits.ts
//
// placeBlock and startBreakingBlock from a player whose game mode edits the
// map (see `@/MapEditor`): any block of the palette placed without being
// carried — nothing comes out of their pockets — and any block broken at
// once, with nothing dropped and nothing left behind (a crop takes its
// soil, a chest what it held). Both at the map editor's reach, and both
// whatever the world's building setting says: a map editor builds the
// worlds nobody else may build in. The rest of the rules are a player's:
// the world's unbreakable blocks stay, a block is placed only into an
// empty cell, never buried under the terrain or through a body.

import type { PlaceBlockRequest } from "@/SocketEvents/PlaceBlockRequest";
import type { StartBreakingBlockRequest } from "@/SocketEvents/StartBreakingBlockRequest";
import {
  blockCellMinCorner,
  createWorldBlock,
  type BlockCellPosition,
} from "@/Blocks/Block";
import { getWorldBlock, removeWorldBlock, setWorldBlock } from "@/Blocks/WorldBlockData";
import { getBlockTypeDefinition, isBlockTypeUnbreakable } from "@/Blocks/BlockType";
import { MAP_EDITOR_REACH } from "@/MapEditor/map-editor-reach";
import { isMapEditorPlaceableBlockType } from "@/MapEditor/map-editor-palette";
import type { IBlockEditSimulationOpts } from "../apply-block-edit";
import {
  isAnyPlayerInsideCell,
  terrainHeightAtCellCenter,
  validateBlockEditActor,
} from "../block-edit-checks";

function cellOf(position: readonly [number, number, number]): BlockCellPosition {
  return [position[0], position[1], position[2]];
}

export function resolveMapEditorPlaceBlock(
  opts: IBlockEditSimulationOpts,
  request: PlaceBlockRequest,
): void {
  const { state, config } = opts;
  const cell: BlockCellPosition = cellOf(request.position);
  if (
    !isMapEditorPlaceableBlockType(request.block_type) ||
    !validateBlockEditActor(opts, request.uid, cell, MAP_EDITOR_REACH) ||
    getWorldBlock(state.blocks, cell)
  ) {
    return;
  }
  if (terrainHeightAtCellCenter(state, cell) >= blockCellMinCorner(cell[1] + 1) - 1e-6) {
    return; // buried under the ground
  }
  const definition = getBlockTypeDefinition(request.block_type);
  if (definition.solid && isAnyPlayerInsideCell(opts, cell)) {
    return;
  }
  const block = createWorldBlock(request.block_type, cell, {
    ...(request.portal_destination !== undefined
      ? { portal_destination: request.portal_destination }
      : {}),
    ...(request.facing !== undefined && definition.orientable ? { facing: request.facing } : {}),
  });
  setWorldBlock(state.blocks, block, config.chunk_size);
  opts.log({ kind: "blockPlaced", block, by_uid: request.uid });
}

export function resolveMapEditorBreakBlock(
  opts: IBlockEditSimulationOpts,
  request: StartBreakingBlockRequest,
): void {
  const { state, config } = opts;
  const cell: BlockCellPosition = cellOf(request.position);
  if (!validateBlockEditActor(opts, request.uid, cell, MAP_EDITOR_REACH)) {
    return;
  }
  const block = getWorldBlock(state.blocks, cell);
  if (!block || isBlockTypeUnbreakable(block.block_type)) {
    return;
  }
  removeWorldBlock(state.blocks, cell, config.chunk_size);
  opts.log({ kind: "blockBroken", position: cell, by_uid: request.uid });
}
