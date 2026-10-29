// apply-edit-terrain.ts
//
// One stroke of the map editor's terrain brush (see `@/MapEditor`) on a
// live world: the smooth ground tiles under the brush (and the ones a
// block beyond, whose aprons border it) reshaped and swapped in for their
// old selves — the world collision follows through the terrain journal —
// the ground cover lying on it moved along, and the lot one `mapEdited`
// entry, so every client redraws the same ground and the database keeps
// it. Refused where the brush reaches into a chunk not generated yet or
// finds no smooth ground under its middle (a terraced or flat world's
// tiles have no heights to move). Answered like the admin per-player
// commands (the map editor is the target).

import type { HeightfieldTerrainDefinition } from "@/Terrain/Terrain";
import {
  MAX_TERRAIN_BRUSH_RADIUS,
  MIN_TERRAIN_BRUSH_RADIUS,
  type ITerrainBrushStroke,
} from "@/MapEditor/terrain-brush/TerrainBrush";
import { applyTerrainStroke } from "@/MapEditor/terrain-brush/apply-terrain-stroke";
import { MAP_EDITOR_REACH } from "@/MapEditor/map-editor-reach";
import isValidUuid from "@/isValidUuid";
import type {
  IEditTerrainCommand,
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
import { reseatGroundCover } from "./ground-cover-reseating";

interface IChunkTile {
  chunk: [number, number];
  tile: HeightfieldTerrainDefinition;
}

export function resolveEditTerrain(
  opts: IMapEditorSimulationOpts,
  command: IEditTerrainCommand,
): TAdminPlayerCommandResult {
  if (command.type !== "editTerrain") {
    throw new TypeError("Invalid command instance for a terrain edit! type !== 'editTerrain'");
  }
  if (!isValidUuid(command.uid)) {
    throw new TypeError("Invalid user ID for a terrain edit!");
  }
  const { state, config } = opts;
  const { request_id, uid } = command;
  const actor = resolveMapEditorActor(state, uid);
  if (!actor.ok) {
    return { request_id, ok: false, code: actor.code };
  }
  const [cx, cz] = command.center;
  if (Math.hypot(actor.position[0] - cx, actor.position[2] - cz) > MAP_EDITOR_REACH) {
    return { request_id, ok: false, code: "out_of_reach" };
  }
  const radius: number = Math.min(MAX_TERRAIN_BRUSH_RADIUS, Math.max(MIN_TERRAIN_BRUSH_RADIUS, command.radius));
  const chunks = chunksCoveringCells(
    [Math.floor(cx - radius) - 1, Math.floor(cz - radius) - 1],
    [Math.ceil(cx + radius) + 1, Math.ceil(cz + radius) + 1],
    config.chunk_size,
  );
  if (!areChunksGenerated(state, chunks)) {
    return { request_id, ok: false, code: "not_generated" };
  }
  const tiles: IChunkTile[] = [];
  for (const chunk of chunks) {
    for (const id of state.terrain.chunks[`(${chunk[0]},${chunk[1]})`] ?? []) {
      const tile = state.terrain.terrains[id];
      if (tile?.geometry_type === "heightfield") {
        tiles.push({ chunk, tile });
      }
    }
  }
  const stroke: ITerrainBrushStroke = {
    tool: command.tool,
    center: [cx, cz],
    radius,
    ...(command.level !== undefined ? { level: command.level } : {}),
  };
  const before: HeightfieldTerrainDefinition[] = tiles.map(({ tile }) => tile);
  const result = applyTerrainStroke(before, stroke);
  if (!result) {
    return { request_id, ok: false, code: "not_sculptable" };
  }
  const recorder = new MapEditRecorder(state, config.chunk_size);
  for (const next of result.tiles) {
    const { chunk, tile } = tiles.find(({ tile }) => tile.id === next.id)!;
    recorder.replaceTerrain(chunk, tile, next);
  }
  const after: HeightfieldTerrainDefinition[] = before.map(
    (tile) => result.tiles.find((next) => next.id === tile.id) ?? tile,
  );
  const ground_cover: number = reseatGroundCover(state, recorder, before, after, result.moved.keys());
  abandonBreaksOnCells(opts, recorder.touchedCells());
  const entry = recorder.entry(uid);
  if (entry) {
    opts.logBlockEdit(entry);
  }
  return {
    request_id,
    ok: true,
    type: "editTerrain",
    uid,
    tool: command.tool,
    vertices: result.moved.size,
    tiles: result.tiles.length,
    ground_cover,
  };
}
