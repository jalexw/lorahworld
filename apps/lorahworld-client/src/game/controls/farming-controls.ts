"use client";

// farming-controls.ts
//
// The right click's farming half (see game/farming/farm-right-click.ts for
// the rules): read what the crosshair is on, and send the harvest, the
// tilling or the sowing — showing the tilled soil or the sown crop at once,
// ahead of the server's confirming blockPlaced (it rolls back if the
// server refuses). A harvest waits for the server, which rolls the yield.

import { blockCellKey } from "@lorahworld/common/Blocks";
import type { ItemUseAction } from "@lorahworld/common/Inventory";
import { sampleTerrainSurface, type ITerrainSurfaceSample } from "@lorahworld/common/Farming";
import type GameServerConnection from "@/lib/GameServerConnection";
import computeAimedWorldTarget from "@/game/world/blocks/aimed-block-target";
import useBlocksStore from "@/stores/useBlocksStore";
import useTerrainStore from "@/stores/useTerrainStore";
import { isWorldBuildingEnabled } from "@/stores/useWorldBuildingStore";
import { playSoundEffect } from "@/game/audio/GameAudioPlayer";
import {
  optimisticFarmingBlock,
  resolveFarmingRightClick,
  type TFarmingRightClick,
} from "@/game/farming/farm-right-click";

/** The loaded terrain's surface under a world point (a hoe's ground check). */
function terrainSurfaceAt(x: number, z: number): ITerrainSurfaceSample | null {
  return sampleTerrainSurface(Object.values(useTerrainStore.getState().terrain_map), x, z);
}

/**
 * What a right click would do to the farm under the local player's
 * crosshair. Where the world disallows building only a harvest is left:
 * tilling and sowing change its blocks.
 */
export function resolveAimedFarmingAction(
  uid: string,
  held: ItemUseAction | undefined,
): TFarmingRightClick | null {
  const block_map = useBlocksStore.getState().block_map;
  const action = resolveFarmingRightClick({
    target: computeAimedWorldTarget(uid),
    blockAt: (x, y, z) => block_map[blockCellKey(x, y, z)],
    terrainSurfaceAt,
    held,
  });
  return action && action.kind !== "harvest" && !isWorldBuildingEnabled() ? null : action;
}

export interface IPerformFarmingActionOpts {
  uid: string;
  connection: GameServerConnection;
  /** The equipped hotbar slot (the hoe or the seeds). */
  inventory_slot: number;
}

/** Send a farming right click to the server, showing what it can at once. */
export function performFarmingAction(
  action: TFarmingRightClick,
  { uid, connection, inventory_slot }: IPerformFarmingActionOpts,
): void {
  const shown = optimisticFarmingBlock(action);
  if (shown) {
    const blocks = useBlocksStore.getState();
    if (blocks.block_map[blockCellKey(...action.cell)]) {
      blocks.optimisticReplaceBlock(shown);
    } else {
      blocks.optimisticPlaceBlock(shown);
    }
  }
  const timestamp: number = Date.now();
  switch (action.kind) {
    case "harvest":
      playSoundEffect("harvest");
      connection.harvestBlock({ type: "harvestBlock", uid, position: action.cell, timestamp });
      return;
    case "till":
      playSoundEffect("till_soil");
      connection.tillSoil({ type: "tillSoil", uid, position: action.cell, inventory_slot, timestamp });
      return;
    case "plant":
      playSoundEffect("plant_seed");
      connection.plantSeed({ type: "plantSeed", uid, position: action.cell, inventory_slot, timestamp });
      return;
  }
}
