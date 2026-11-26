// pvp-labels.ts
//
// How the client names each per-world PvP setting (see `PVP_SETTINGS` in
// @lorahworld/common/WorldDefinition): the admin worlds page's badge and the
// create world dialog read this table, so a new setting is named once.

import type { PvpSetting } from "@lorahworld/common/WorldDefinition";

export interface IPvpLabel {
  /** Short name, for a badge or a select option. */
  readonly label: string;
  /** One line on what the setting does. */
  readonly description: string;
}

export const PVP_LABELS: Readonly<Record<PvpSetting, IPvpLabel>> = {
  enabled: {
    label: "PvP",
    description: "Players' strikes, arrows and spells wound each other",
  },
  disabled: {
    label: "No PvP",
    description: "Players never hurt each other; monsters still do",
  },
};

export function getPvpLabel(setting: PvpSetting): IPvpLabel {
  return PVP_LABELS[setting];
}
