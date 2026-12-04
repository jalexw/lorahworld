"use client";

import { useEffect, useRef, type ReactElement } from "react";
import { cn } from "@schemavaults/ui";
import usePlayerMovementsStore from "@/stores/usePlayerMovementsStore";
import useCameraOrientationStore from "@/stores/useCameraOrientationStore";
import useBlocksStore from "@/stores/useBlocksStore";
import useActiveUserUid from "@/hooks/useActiveUserUid";
import usePartyStore from "@/stores/usePartyStore";
import { listOtherPartyMemberUids } from "@/game/party/party-lookup";
import {
  OVERHEAD_MAP_BACKGROUND_COLOR,
  type OverheadTerrainRaster,
} from "./overhead-terrain-raster";
import {
  overheadRasterDestinationRect,
  playerMarkerRotationDegrees,
  type OverheadMapViewport,
} from "./map-view";
import useOverheadTerrainRaster from "./useOverheadTerrainRaster";
import { drawMapDungeonRifts, mapDungeonRiftsFor } from "./draw-map-dungeon-rifts";
import {
  drawMapPartyMembers,
  mapPartyMembers,
  partyMemberPositionsKey,
} from "./draw-map-party-members";
import { measurePerf } from "@/game/perf/frame-profiler-instance";

export interface OverheadTerrainCanvasProps {
  widthPx: number;
  heightPx: number;
  /** World units shown across the canvas width. */
  worldSpan: number;
  className?: string;
}

/** Wrap a raster in an offscreen canvas `drawImage` can blit from. */
function rasterToCanvas(raster: OverheadTerrainRaster): HTMLCanvasElement {
  const canvas = document.createElement("canvas");
  canvas.width = raster.width;
  canvas.height = raster.height;
  canvas
    .getContext("2d")
    ?.putImageData(new ImageData(raster.data, raster.width, raster.height), 0, 0);
  return canvas;
}

/**
 * The overhead terrain view centred on the local player, north up, with a
 * marker showing which way the camera faces, one on every open dungeon
 * rift and one on every member of their party in the world. Re-blits the
 * shared terrain raster whenever the player moves or turns, a party member
 * moves or the blocks change (coalesced to one draw per animation frame) —
 * the raster itself only rebuilds when terrain loads.
 */
export default function OverheadTerrainCanvas({
  widthPx,
  heightPx,
  worldSpan,
  className,
}: OverheadTerrainCanvasProps): ReactElement {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const markerRef = useRef<SVGSVGElement>(null);
  const uid: string = useActiveUserUid();
  const raster = useOverheadTerrainRaster();

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || widthPx <= 0 || heightPx <= 0) {
      return;
    }
    const dpr = window.devicePixelRatio || 1;
    canvas.width = Math.round(widthPx * dpr);
    canvas.height = Math.round(heightPx * dpr);
    const context = canvas.getContext("2d");
    if (!context) {
      return;
    }
    const terrainImage = raster
      ? measurePerf("map.rasterToCanvas", () => rasterToCanvas(raster))
      : null;

    // The other members of the local player's party (their positions are
    // known while they play in this world)
    const partyMemberUids = (): ReadonlySet<string> =>
      listOtherPartyMemberUids(usePartyStore.getState().party, uid);

    let frame = 0;
    const draw = (): void => measurePerf("map.draw", (): void => {
      frame = 0;
      const position =
        usePlayerMovementsStore.getState().player_positions[uid]?.position;
      const view: OverheadMapViewport = {
        center_x: position?.[0] ?? 0,
        center_z: position?.[2] ?? 0,
        world_span: worldSpan,
        width_px: widthPx,
        height_px: heightPx,
      };
      context.setTransform(dpr, 0, 0, dpr, 0, 0);
      context.fillStyle = OVERHEAD_MAP_BACKGROUND_COLOR;
      context.fillRect(0, 0, widthPx, heightPx);
      if (terrainImage && raster) {
        const rect = overheadRasterDestinationRect(raster, view);
        // Nearest-neighbour keeps the tile edges crisp when magnified
        context.imageSmoothingEnabled = false;
        context.drawImage(terrainImage, rect.x, rect.y, rect.width, rect.height);
      }
      drawMapDungeonRifts(
        context,
        view,
        mapDungeonRiftsFor(useBlocksStore.getState().block_chunks),
      );
      drawMapPartyMembers(
        context,
        view,
        mapPartyMembers(usePlayerMovementsStore.getState().player_positions, partyMemberUids()),
      );
      if (markerRef.current) {
        const yaw = useCameraOrientationStore.getState().yaw;
        markerRef.current.style.transform = `translate(-50%, -50%) rotate(${playerMarkerRotationDegrees(yaw)}deg)`;
      }
    });
    const schedule = (): void => {
      if (!frame) {
        frame = requestAnimationFrame(draw);
      }
    };
    const unsubscribeMovement = usePlayerMovementsStore.subscribe(
      (state) => state.player_positions[uid]?.position,
      schedule,
    );
    const unsubscribeOrientation = useCameraOrientationStore.subscribe(schedule);
    // Party members walking about, and the party's comings and goings
    const unsubscribePartyMovement = usePlayerMovementsStore.subscribe(
      (state) => partyMemberPositionsKey(state.player_positions, partyMemberUids()),
      schedule,
    );
    const unsubscribeParty = usePartyStore.subscribe(schedule);
    // Rifts open and close as blocks
    const unsubscribeBlocks = useBlocksStore.subscribe(
      (state) => state.block_chunks,
      schedule,
    );
    schedule();
    return () => {
      unsubscribeMovement();
      unsubscribeOrientation();
      unsubscribePartyMovement();
      unsubscribeParty();
      unsubscribeBlocks();
      if (frame) {
        cancelAnimationFrame(frame);
      }
    };
  }, [uid, raster, widthPx, heightPx, worldSpan]);

  return (
    <div
      className={cn("relative overflow-hidden", className)}
      style={{ width: widthPx, height: heightPx }}
    >
      <canvas
        ref={canvasRef}
        role="img"
        aria-label="Overhead map of the surrounding terrain"
        className="block"
        style={{ width: widthPx, height: heightPx }}
      />
      {/* The player: always at the centre, pointing where the camera looks */}
      <svg
        ref={markerRef}
        aria-hidden
        viewBox="0 0 16 16"
        className="pointer-events-none absolute left-1/2 top-1/2 h-4 w-4 drop-shadow"
        style={{ transform: "translate(-50%, -50%)" }}
      >
        <path
          d="M8 1 L14 15 L8 11 L2 15 Z"
          fill="#FFFFFF"
          stroke="#000000"
          strokeWidth="1"
          strokeLinejoin="round"
        />
      </svg>
      <span
        aria-hidden
        className="pointer-events-none absolute left-1/2 top-0.5 -translate-x-1/2 text-[10px] font-bold leading-none text-white/80 drop-shadow"
      >
        N
      </span>
    </div>
  );
}
