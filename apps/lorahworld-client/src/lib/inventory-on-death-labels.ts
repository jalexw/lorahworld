// inventory-on-death-labels.ts
//
// How the client names each per-world inventory-on-death rule (see
// `INVENTORY_ON_DEATH_SETTINGS` in @lorahworld/common/WorldDefinition): the
// admin worlds page's badge and the create world dialog read this table, so a
// new rule is named once.

import type { InventoryOnDeathSetting } from "@lorahworld/common/WorldDefinition";

export interface IInventoryOnDeathLabel {
  /** Short name, for a badge or a select option. */
  readonly label: string;
  /** One line on what a killed player's inventory does. */
  readonly description: string;
}

export const INVENTORY_ON_DEATH_LABELS: Readonly<
  Record<InventoryOnDeathSetting, IInventoryOnDeathLabel>
> = {
  keep_all: {
    label: "Keep all",
    description: "A killed player respawns with everything they carried",
  },
  drop_all: {
    label: "Drop all",
    description: "A killed player's whole inventory spills out where they fell",
  },
  keep_equipment: {
    label: "Keep equipment",
    description:
      "Blocks, food and other resources spill out; weapons, tools and spell foci stay",
  },
};

export function getInventoryOnDeathLabel(
  setting: InventoryOnDeathSetting,
): IInventoryOnDeathLabel {
  return INVENTORY_ON_DEATH_LABELS[setting];
}
