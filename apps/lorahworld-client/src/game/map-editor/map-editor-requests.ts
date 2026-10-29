"use client";

// map-editor-requests.ts
//
// The map editor's acknowledged tools: setting the selected prefab down in
// the aimed cell, and a stroke of the terrain brush round the aimed ground.
// The server answers each (see `placePrefab` / `editTerrain`): a refusal is
// shown as a toast with its reason, a prefab set down as a toast saying
// what was built, a stroke silently — its ground arrives as a `mapEdited`.
// Only one stroke is in flight at a time, so a held brush never queues up
// strokes faster than the server answers them.

import { getPrefabDefinition } from "@lorahworld/common/Prefabs";
import type { TerrainBrushToolId } from "@lorahworld/common/MapEditor";
import useMapEditorStore from "@/stores/useMapEditorStore";
import { aimMapEditor, brushCenterOf, placeCellOf } from "./map-editor-aim";
import type { IMapEditorEditOpts } from "./map-editor-block-edits";

/** How long a map editor tool waits on the server's answer. */
export const MAP_EDITOR_ACK_TIMEOUT_MS = 5_000 as const satisfies number;

/** Set the selected prefab down in the aimed cell; whether it was asked for. */
export function setPrefabDown(opts: IMapEditorEditOpts): boolean {
  const anchor = placeCellOf(aimMapEditor(opts.uid));
  if (!anchor) {
    return false;
  }
  const { prefab_id, rotation, seed } = useMapEditorStore.getState();
  const name: string = getPrefabDefinition(prefab_id).display_name;
  opts.connection
    .placePrefab({ prefab_id, anchor, rotation, seed }, MAP_EDITOR_ACK_TIMEOUT_MS)
    .then((response): void => {
      if (response.ok) {
        opts.notify({
          title: `${name} set down`,
          description: `${response.placed} block(s) laid${response.cleared > 0 ? `, ${response.cleared} cleared` : ""}.`,
        });
      } else {
        opts.notify({ title: `Could not set the ${name.toLowerCase()} down`, description: response.reason });
      }
    })
    .catch((error: unknown): void => {
      opts.notify({ title: `Setting the ${name.toLowerCase()} down failed`, description: String(error) });
    });
  return true;
}

export interface ITerrainBrushStroker {
  /** One stroke round the aimed ground (skipped while the last awaits its answer). */
  stroke: (brush: TerrainBrushToolId, radius: number, level?: number) => boolean;
}

export function createTerrainBrushStroker(opts: IMapEditorEditOpts): ITerrainBrushStroker {
  let in_flight = false;
  return {
    stroke: (brush, radius, level): boolean => {
      const center = brushCenterOf(aimMapEditor(opts.uid));
      if (!center || in_flight) {
        return false;
      }
      in_flight = true;
      opts.connection
        .editTerrain(
          { tool: brush, center, radius, ...(level === undefined ? {} : { level }) },
          MAP_EDITOR_ACK_TIMEOUT_MS,
        )
        .then((response): void => {
          if (!response.ok) {
            opts.notify({ title: "The terrain brush did nothing", description: response.reason });
          }
        })
        .catch((error: unknown): void => {
          opts.notify({ title: "The terrain brush failed", description: String(error) });
        })
        .finally((): void => {
          in_flight = false;
        });
      return true;
    },
  };
}
