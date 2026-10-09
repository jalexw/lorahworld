// building-labels.ts
//
// How the client names each per-world building setting (see
// `BUILDING_SETTINGS` in @lorahworld/common/WorldDefinition): the admin
// worlds page's badge and the create world dialog read this table, so a new
// setting is named once.

import type { BuildingSetting } from "@lorahworld/common/WorldDefinition";

export interface IBuildingLabel {
  /** Short name, for a badge or a select option. */
  readonly label: string;
  /** One line on what the setting does. */
  readonly description: string;
}

export const BUILDING_LABELS: Readonly<Record<BuildingSetting, IBuildingLabel>> = {
  enabled: {
    label: "Building",
    description: "Players place and break blocks, till and sow",
  },
  disabled: {
    label: "No building",
    description: "Nobody places or breaks blocks, tills or sows (a dungeon's walls stand this way)",
  },
};

export function getBuildingLabel(setting: BuildingSetting): IBuildingLabel {
  return BUILDING_LABELS[setting];
}
