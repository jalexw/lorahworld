// mob-spawning-labels.ts
//
// How the client names each per-world mob spawning setting (see
// `MOB_SPAWNING_SETTINGS` in @lorahworld/common/WorldDefinition): the
// admin worlds page's badge, the wiki's test world stats and the `/mobs`
// chat command all read this table, so a new setting is named once.

import type { MobSpawningSetting } from "@lorahworld/common/WorldDefinition";

export interface IMobSpawningLabel {
  /** Short name, for a badge or a stat value. */
  readonly label: string;
  /** One line on what the setting lets into the world. */
  readonly description: string;
}

export const MOB_SPAWNING_LABELS: Readonly<
  Record<MobSpawningSetting, IMobSpawningLabel>
> = {
  standard: {
    label: "Standard",
    description:
      "Every mob spawns near living players on the normal interval: monsters in the dark, animals by day",
  },
  peaceful: {
    label: "Peaceful",
    description:
      "Only the passive animals spawn — nothing that deals damage, and no structure garrisons",
  },
  "no-mobs": {
    label: "No mobs",
    description: "No mob ever spawns, animals included",
  },
};

export function getMobSpawningLabel(setting: MobSpawningSetting): IMobSpawningLabel {
  return MOB_SPAWNING_LABELS[setting];
}
