// dungeon-clears.ts
//
// The dungeons each player has cleared (`state.player_dungeons_cleared`,
// see @/Dungeons/cleared-dungeons): set from what they carry as they join,
// forgotten as they leave (it goes with their snapshot), and added to when
// a dungeon falls with them in it — everyone taking part (not a spectator
// or map editor) is credited, standing or fallen, and told how far they
// have come towards the dungeons that only open to those who cleared the
// rest (the Demon King's Castle).

import type { ILorahworldServerGameState } from "../../game-state-schema";
import type { DungeonTypeId } from "@/Dungeons/DungeonType";
import { withClearedDungeon } from "@/Dungeons/cleared-dungeons";
import { describeRiftUnlockProgress } from "@/Dungeons/dungeon-unlocks";
import { getPlayerGameModeDefinition } from "../apply-admin-set-game-mode";
import type { TDungeonLogEntry } from "./dungeon-log";

/** The dungeon types a player has cleared (none for a uid not in the game). */
export function playerDungeonsCleared(
  state: Pick<ILorahworldServerGameState, "player_dungeons_cleared">,
  uid: string,
): readonly DungeonTypeId[] {
  return state.player_dungeons_cleared?.[uid] ?? [];
}

/** Record a player's cleared dungeons (none forgets them). */
export function setPlayerDungeonsCleared(
  state: Pick<ILorahworldServerGameState, "player_dungeons_cleared">,
  uid: string,
  cleared: readonly DungeonTypeId[],
): void {
  if (cleared.length > 0) {
    (state.player_dungeons_cleared ??= {})[uid] = [...cleared];
  } else if (state.player_dungeons_cleared) {
    delete state.player_dungeons_cleared[uid];
  }
}

/**
 * Credit everyone taking part in the world with clearing a dungeon of this
 * type, and tell each one new to it how far they have come towards the
 * dungeons that unlock (a line each). Returns who was credited for the
 * first time.
 */
export function creditDungeonClear(
  state: ILorahworldServerGameState,
  dungeon_type_id: DungeonTypeId,
  log: (entry: TDungeonLogEntry) => void,
): string[] {
  const credited: string[] = [];
  for (const uid of state.users) {
    if (!getPlayerGameModeDefinition(state, uid).interacts) {
      continue;
    }
    const before: readonly DungeonTypeId[] = playerDungeonsCleared(state, uid);
    if (before.includes(dungeon_type_id)) {
      continue;
    }
    const after: DungeonTypeId[] = withClearedDungeon(before, dungeon_type_id);
    setPlayerDungeonsCleared(state, uid, after);
    credited.push(uid);
    for (const message of describeRiftUnlockProgress(after)) {
      log({ kind: "worldMessage", message, to_uids: [uid] });
    }
  }
  return credited;
}
