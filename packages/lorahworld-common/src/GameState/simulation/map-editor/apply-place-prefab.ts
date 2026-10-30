// apply-place-prefab.ts
//
// The map editor's prefab tool (see `@/Prefabs`): set a pre-made structure
// down whole at the cell the map editor aims at. It claims its bounds from
// its ground layer up — whatever stood inside them is cleared — then lays
// its blocks, its foundation (a castle's plinth) down to the ground read
// from the live terrain. The world's own unbreakable blocks are left
// standing, and nothing reaching into an ungenerated chunk or out of the
// world's height is built. The whole of it is one `mapEdited` entry.
// Answered like the admin per-player commands (the map editor is the
// target), with how much was built or why nothing was.

import { isBlockCellWithinInteractionReach, isBlockYInWorldBounds } from "@/Blocks/Block";
import { blocksInChunk } from "@/Blocks/WorldBlockData";
import { MAP_EDITOR_REACH } from "@/MapEditor/map-editor-reach";
import { getPrefabDefinition } from "@/Prefabs/prefabs/registry";
import { normalizePrefabRotation } from "@/Prefabs/prefab-rotation";
import type { IPrefabBounds, IPrefabPlacementContext } from "@/Prefabs/PrefabType";
import isValidUuid from "@/isValidUuid";
import type {
  IPlacePrefabCommand,
  TAdminPlayerCommandResult,
} from "../../admin-player-commands";
import { resolveMapEditorActor } from "./map-editor-actor";
import { MapEditRecorder } from "./map-edit-recorder";
import {
  abandonBreaksOnCells,
  areChunksGenerated,
  chunksCoveringCells,
  type IMapEditorSimulationOpts,
} from "./map-editor-opts";
import { prefabGroundCellY } from "./prefab-ground";

function isInBounds(bounds: IPrefabBounds, [x, y, z]: readonly [number, number, number]): boolean {
  const { min, max } = bounds;
  return x >= min[0] && x <= max[0] && y >= min[1] && y <= max[1] && z >= min[2] && z <= max[2];
}

export function resolvePlacePrefab(
  opts: IMapEditorSimulationOpts,
  command: IPlacePrefabCommand,
): TAdminPlayerCommandResult {
  if (command.type !== "placePrefab") {
    throw new TypeError("Invalid command instance for placing a prefab! type !== 'placePrefab'");
  }
  if (!isValidUuid(command.uid)) {
    throw new TypeError("Invalid user ID for placing a prefab!");
  }
  const { state, config } = opts;
  const { request_id, uid } = command;
  const actor = resolveMapEditorActor(state, uid);
  if (!actor.ok) {
    return { request_id, ok: false, code: actor.code };
  }
  const anchor: [number, number, number] = [command.anchor[0], command.anchor[1], command.anchor[2]];
  if (!isBlockCellWithinInteractionReach(actor.position, anchor, MAP_EDITOR_REACH)) {
    return { request_id, ok: false, code: "out_of_reach" };
  }
  const prefab = getPrefabDefinition(command.prefab_id);
  const context: IPrefabPlacementContext = {
    anchor,
    rotation: normalizePrefabRotation(command.rotation),
    seed: command.seed,
    groundCellY: prefabGroundCellY(state, config.chunk_size, anchor[1]),
  };
  const bounds: IPrefabBounds = prefab.bounds(context);
  const chunks = chunksCoveringCells([bounds.min[0], bounds.min[2]], [bounds.max[0], bounds.max[2]], config.chunk_size);
  if (!areChunksGenerated(state, chunks)) {
    return { request_id, ok: false, code: "not_generated" };
  }
  const placement = prefab.place(context);
  if (!placement.blocks.every((block) => isBlockYInWorldBounds(block.position[1])) || !isBlockYInWorldBounds(bounds.max[1])) {
    return { request_id, ok: false, code: "out_of_reach" };
  }
  const recorder = new MapEditRecorder(state, config.chunk_size);
  for (const [chunk_x, chunk_y] of chunks) {
    for (const block of blocksInChunk(state.blocks, `(${chunk_x},${chunk_y})`)) {
      if (isInBounds(bounds, block.position)) {
        recorder.clear(block.position);
      }
    }
  }
  for (const block of placement.blocks) {
    recorder.place(block);
  }
  abandonBreaksOnCells(opts, recorder.touchedCells());
  const entry = recorder.entry(uid);
  if (entry) {
    opts.logBlockEdit(entry);
  }
  const [min, max] = [bounds.min, bounds.max];
  return {
    request_id,
    ok: true,
    type: "placePrefab",
    uid,
    prefab_id: command.prefab_id,
    placed: recorder.placedCount,
    cleared: recorder.brokenCount,
    bounds: { min: [min[0], min[1], min[2]], max: [max[0], max[1], max[2]] },
  };
}
