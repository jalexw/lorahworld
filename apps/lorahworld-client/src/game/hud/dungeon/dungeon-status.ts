// dungeon-status.ts
//
// What the dungeon panel says, from the server's latest dungeonStatus:
// the dungeon's name, how many of its monsters are slain, and whether the
// way out has opened. Pure, so it is tested without a DOM.

import { getDungeonTypeDefinition } from "@lorahworld/common/Dungeons";
import type { AnnounceDungeonStatusEvent } from "@lorahworld/common/SocketEvents";

export interface IDungeonStatusView {
  /** The dungeon's name ("The Old Crypt"). */
  title: string;
  /** "12 / 23 monsters slain", or the way out once cleared. */
  progress_label: string;
  /** How much of the roster is slain, 0..1 (1 once cleared). */
  fraction: number;
  cleared: boolean;
}

export function describeDungeonStatus(
  status: Pick<
    AnnounceDungeonStatusEvent,
    "dungeon_type_id" | "monsters_total" | "monsters_slain" | "cleared"
  >,
): IDungeonStatusView {
  const title: string = getDungeonTypeDefinition(status.dungeon_type_id).display_name;
  const total: number = Math.max(0, status.monsters_total);
  const slain: number = Math.min(total, Math.max(0, status.monsters_slain));
  if (status.cleared) {
    return {
      title,
      progress_label: "Cleared — the rift out has opened",
      fraction: 1,
      cleared: true,
    };
  }
  const remaining: number = total - slain;
  return {
    title,
    progress_label: `${slain} / ${total} monsters slain · ${remaining} remain${remaining === 1 ? "s" : ""}`,
    fraction: total > 0 ? slain / total : 0,
    cleared: false,
  };
}
