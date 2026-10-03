"use client";

import { useRef, type ReactElement } from "react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@schemavaults/ui";
import useMapOpenStore from "@/stores/useMapOpenStore";
import useElementSize from "@/hooks/useElementSize";
import OverheadTerrainCanvas from "./OverheadTerrainCanvas";
import useOverheadTerrainRaster from "./useOverheadTerrainRaster";
import { fitWorldSpan } from "./map-view";
import { MINIMAP_WORLD_SPAN } from "./Minimap";

/**
 * The world map (M key): the whole loaded terrain from above, filling the
 * screen and centred on the player. Closes on M or Esc.
 */
export default function MapDialog(): ReactElement {
  const open = useMapOpenStore((state) => state.open);
  const setOpen = useMapOpenStore((state) => state.setOpen);

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogContent
        className={
          "flex h-dvh w-screen max-w-none flex-col gap-2 rounded-none border-0 p-4 sm:max-w-none sm:rounded-none"
        }
      >
        <DialogHeader>
          <DialogTitle className="font-display tracking-wide">Map</DialogTitle>
          <DialogDescription>
            The terrain around you from above, north up; crimson markers are
            open dungeon rifts. Press M or Esc to close.
          </DialogDescription>
        </DialogHeader>
        <FullScreenMapCanvas />
      </DialogContent>
    </Dialog>
  );
}

/** Fills whatever space the dialog leaves it, fitting all loaded terrain. */
function FullScreenMapCanvas(): ReactElement {
  const containerRef = useRef<HTMLDivElement>(null);
  const { width, height } = useElementSize(containerRef);
  const raster = useOverheadTerrainRaster();
  const worldSpan: number = raster
    ? fitWorldSpan(
        raster.width / raster.pixels_per_world_unit,
        raster.height / raster.pixels_per_world_unit,
        width,
        height,
      )
    : MINIMAP_WORLD_SPAN;
  const widthPx = Math.floor(width);
  const heightPx = Math.floor(height);

  return (
    <div
      ref={containerRef}
      className="flex min-h-0 flex-1 items-center justify-center overflow-hidden rounded-lg border border-gray-400/60"
    >
      {widthPx > 0 && heightPx > 0 && (
        <OverheadTerrainCanvas
          widthPx={widthPx}
          heightPx={heightPx}
          worldSpan={worldSpan}
        />
      )}
    </div>
  );
}
