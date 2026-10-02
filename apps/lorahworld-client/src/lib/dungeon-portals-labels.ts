// dungeon-portals-labels.ts
//
// How the client names each per-world dungeon portal setting (see
// `DUNGEON_PORTALS_SETTINGS` in @lorahworld/common/WorldDefinition): the
// admin worlds page's badge and the create world dialog read this table, so
// a new setting is named once.

import type { DungeonPortalsSetting } from "@lorahworld/common/WorldDefinition";

export interface IDungeonPortalsLabel {
  /** Short name, for a badge or a select option. */
  readonly label: string;
  /** One line on what the setting does. */
  readonly description: string;
}

export const DUNGEON_PORTALS_LABELS: Readonly<
  Record<DungeonPortalsSetting, IDungeonPortalsLabel>
> = {
  enabled: {
    label: "Rifts open",
    description:
      "Now and then a rift to a dungeon tears open near a player; stepping through creates and enters the dungeon",
  },
  disabled: {
    label: "No rifts",
    description: "No rifts to dungeons ever open in the world",
  },
};

export function getDungeonPortalsLabel(
  setting: DungeonPortalsSetting,
): IDungeonPortalsLabel {
  return DUNGEON_PORTALS_LABELS[setting];
}
