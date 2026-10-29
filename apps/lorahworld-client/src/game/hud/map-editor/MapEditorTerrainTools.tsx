"use client";

import type { ReactElement } from "react";
import { Label, Slider, cn } from "@schemavaults/ui";
import {
  MAX_TERRAIN_BRUSH_RADIUS,
  MIN_TERRAIN_BRUSH_RADIUS,
  TERRAIN_BRUSH_TOOLS,
  terrainBrushToolIds,
} from "@lorahworld/common/MapEditor";
import useMapEditorStore from "@/stores/useMapEditorStore";

/**
 * The map editor's terrain brushes — raise, lower, flatten, smooth (see
 * `@lorahworld/common/MapEditor`) — and the brush's radius ([ and ] in the
 * world). Hold the attack hand on the ground to stroke the brush.
 */
export default function MapEditorTerrainTools(): ReactElement {
  const brush = useMapEditorStore((state) => state.brush);
  const radius = useMapEditorStore((state) => state.radius);
  const { selectBrush, setRadius } = useMapEditorStore.getState();

  return (
    <div className="flex flex-col gap-3">
      <ul className="grid grid-cols-1 gap-2 sm:grid-cols-2" aria-label="Terrain brushes">
        {terrainBrushToolIds.map((tool_id) => {
          const tool = TERRAIN_BRUSH_TOOLS[tool_id];
          return (
            <li key={tool_id}>
              <button
                type="button"
                aria-pressed={tool_id === brush}
                data-brush={tool_id}
                onClick={(): void => selectBrush(tool_id)}
                className={cn(
                  "pointer-events-auto flex h-full w-full flex-col gap-1 rounded-lg border p-2 text-left hover:cursor-pointer",
                  tool_id === brush
                    ? "border-yellow-400 bg-yellow-400/10"
                    : "border-border bg-muted/40 hover:border-foreground/50",
                )}
              >
                <span className="text-sm font-semibold">{tool.display_name}</span>
                <span className="text-xs text-muted-foreground">{tool.description}</span>
              </button>
            </li>
          );
        })}
      </ul>
      <div className="flex flex-col gap-2">
        <Label htmlFor="map-editor-brush-radius">Brush radius: {radius} blocks</Label>
        <Slider
          id="map-editor-brush-radius"
          name="map-editor-brush-radius"
          value={[radius]}
          onValueChange={([value]): void => {
            if (typeof value === "number") {
              setRadius(value);
            }
          }}
          min={MIN_TERRAIN_BRUSH_RADIUS}
          max={MAX_TERRAIN_BRUSH_RADIUS}
          step={1}
          className="w-full pointer-events-auto hover:cursor-pointer"
        />
      </div>
      <p className="text-xs text-muted-foreground">
        The brush shapes smooth ground only — a terraced or flat world&apos;s ground cannot be sculpted. Grass and
        flowers move with the ground; trees and buildings stay where they stand.
      </p>
    </div>
  );
}
