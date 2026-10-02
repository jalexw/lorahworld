// world-dungeon-label.ts
//
// How the client names a dungeon world's dungeon and progress (see
// `WorldOverview.dungeon`): the admin worlds page's Dungeon column and the
// `/worlds` chat listing read this, so both say the same thing.

import {
  getDungeonTypeDefinition,
  summarizeDungeonProgress,
  type WorldDungeon,
} from "@lorahworld/common/Dungeons";
import type { WorldId } from "@lorahworld/common/WorldDefinition";

export interface IWorldDungeonLabel {
  /** "The Old Crypt: 5 / 23 slain", or "The Old Crypt: cleared". */
  readonly label: string;
  /** Where its exit leads, for a tooltip. */
  readonly description: string;
  readonly cleared: boolean;
}

export function describeWorldDungeon(
  world_id: WorldId,
  dungeon: WorldDungeon,
): IWorldDungeonLabel {
  const name: string = getDungeonTypeDefinition(dungeon.dungeon_type_id).display_name;
  const progress = summarizeDungeonProgress(world_id, dungeon);
  return {
    label: progress.cleared
      ? `${name}: cleared`
      : `${name}: ${progress.monsters_slain} / ${progress.monsters_total} slain`,
    description: `A dungeon behind a rift in world '${dungeon.return_world_id}'; its way out leads back there.`,
    cleared: progress.cleared,
  };
}
