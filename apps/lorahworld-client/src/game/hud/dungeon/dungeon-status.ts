// dungeon-status.ts
//
// What the dungeon panel says, from the server's latest dungeonStatus:
// the dungeon's name, its objective and how far along it is, and whether
// the way out has opened. A dungeon to be emptied counts its monsters
// slain; one whose objective is its boss names who must die ("Slay the
// Demon King") and fills its bar as the bosses fall, counting the rest of
// the slain below. Pure, so it is tested without a DOM.

import {
  getDungeonTypeDefinition,
  nameDungeonTargets,
} from "@lorahworld/common/Dungeons";
import type { AnnounceDungeonStatusEvent } from "@lorahworld/common/SocketEvents";

export interface IDungeonStatusView {
  /** The dungeon's name ("The Old Crypt"). */
  title: string;
  /** Who must die, when it is not simply everyone ("Slay the Demon King"); null otherwise. */
  objective_label: string | null;
  /** "12 / 23 monsters slain · 11 remain", or the way out once cleared. */
  progress_label: string;
  /** How much of the objective is done, 0..1 (1 once cleared). */
  fraction: number;
  cleared: boolean;
}

export type TDungeonStatusFields = Pick<
  AnnounceDungeonStatusEvent,
  | "dungeon_type_id"
  | "monsters_total"
  | "monsters_slain"
  | "objective_id"
  | "targets_total"
  | "targets_slain"
  | "targets_remaining"
  | "cleared"
>;

export function describeDungeonStatus(status: TDungeonStatusFields): IDungeonStatusView {
  const title: string = getDungeonTypeDefinition(status.dungeon_type_id).display_name;
  const total: number = Math.max(0, status.monsters_total);
  const slain: number = Math.min(total, Math.max(0, status.monsters_slain));
  const slayAll: boolean = status.objective_id === "slay_all";
  if (status.cleared) {
    return {
      title,
      objective_label: null,
      progress_label: "Cleared — the rift out has opened",
      fraction: 1,
      cleared: true,
    };
  }
  if (slayAll) {
    const remaining: number = total - slain;
    return {
      title,
      objective_label: null,
      progress_label: `${slain} / ${total} monsters slain · ${remaining} remain${remaining === 1 ? "s" : ""}`,
      fraction: total > 0 ? slain / total : 0,
      cleared: false,
    };
  }
  const targets: number = Math.max(0, status.targets_total);
  const targetsSlain: number = Math.min(targets, Math.max(0, status.targets_slain));
  return {
    title,
    objective_label: `Slay ${nameDungeonTargets(status.targets_remaining)}`,
    progress_label: `${slain} / ${total} monsters slain`,
    fraction: targets > 0 ? targetsSlain / targets : 0,
    cleared: false,
  };
}
