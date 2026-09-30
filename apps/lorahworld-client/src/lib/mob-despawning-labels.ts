// mob-despawning-labels.ts
//
// How the client names each per-world mob despawning setting (see
// `MOB_DESPAWNING_SETTINGS` in @lorahworld/common/WorldDefinition): the admin
// worlds page's badge and the create world dialog read this table, so a new
// setting is named once.

import type { MobDespawningSetting } from "@lorahworld/common/WorldDefinition";

export interface IMobDespawningLabel {
  /** Short name, for a badge or a select option. */
  readonly label: string;
  /** One line on what the setting does with far-away mobs. */
  readonly description: string;
}

export const MOB_DESPAWNING_LABELS: Readonly<
  Record<MobDespawningSetting, IMobDespawningLabel>
> = {
  distant: {
    label: "Distant",
    description: "Mobs left far from every player for a while are removed",
  },
  never: {
    label: "Never",
    description:
      "Mobs stay until they are killed, however far players roam (dungeon-style)",
  },
};

export function getMobDespawningLabel(
  setting: MobDespawningSetting,
): IMobDespawningLabel {
  return MOB_DESPAWNING_LABELS[setting];
}
