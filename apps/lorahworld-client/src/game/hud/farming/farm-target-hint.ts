// farm-target-hint.ts
//
// What the HUD says under the crosshair about the farm it rests on (see
// @lorahworld/common/Farming): a crop's or a hive's name and stage — "Bee
// hive · Half full (3/5)" — and, once it is ripe or full, the harvest the
// right click makes; tilled soil says it is ready for seeds. Pure, from
// the aimed block and the held item.

import type { WorldBlockDefinition } from "@lorahworld/common/Blocks";
import type { ItemUseAction } from "@lorahworld/common/Inventory";
import {
  getFarmBlockDefinition,
  getFarmBlockLastStage,
  getFarmBlockStageName,
  isFarmBlockHarvestable,
  isSoilBlockType,
} from "@lorahworld/common/Farming";

export interface IFarmTargetHint {
  /** "Bee hive", "Wheat", "Tilled soil". */
  title: string;
  /** The stage, "Half full (3/5)", or what the soil is for. */
  detail: string;
  /** What a right click does here now, if anything farming-related. */
  action: string | null;
  /** Ripe or full: the HUD highlights it. */
  ready: boolean;
}

/** The hint for the aimed block, or null when it is not a farming block. */
export function describeFarmTarget(
  block: WorldBlockDefinition | undefined,
  held: ItemUseAction | undefined,
): IFarmTargetHint | null {
  if (!block) {
    return null;
  }
  const definition = getFarmBlockDefinition(block.block_type);
  if (definition) {
    const stage: number = block.growth_stage ?? 0;
    const ready: boolean = isFarmBlockHarvestable(block);
    return {
      title: definition.display_name,
      detail: `${getFarmBlockStageName(definition, stage)} (${stage + 1}/${getFarmBlockLastStage(definition) + 1})`,
      action: ready ? `Right click: ${definition.harvest.action_name}` : null,
      ready,
    };
  }
  if (isSoilBlockType(block.block_type)) {
    return {
      title: "Tilled soil",
      detail: "Ready for seeds",
      action: held?.kind === "plant" ? "Right click: Sow" : null,
      ready: false,
    };
  }
  return null;
}

/** Whether two hints read the same (so the HUD re-renders only on a change). */
export function isSameFarmTargetHint(
  a: IFarmTargetHint | null,
  b: IFarmTargetHint | null,
): boolean {
  if (a === null || b === null) {
    return a === b;
  }
  return a.title === b.title && a.detail === b.detail && a.action === b.action && a.ready === b.ready;
}
