// remove-player.ts
//
// A player leaving a world: what they carried snapshotted for persistence,
// then every record of them taken out of the state.

import type { TBlockEditLogEntry } from "@/Blocks/BlockEditLogEntry";
import { DEFAULT_GAME_MODE_ID } from "@/GameModes/GameModeId";
import isValidUuid from "@/isValidUuid";
import type { ILorahworldServerGameState } from "../game-state-schema";
import { snapshotPlayerState, type IPlayerStateSnapshot } from "../player-persistence";
import { forgetHeldItem } from "../simulation/apply-held-items";
import { clearFishingLine } from "../simulation/fishing";
import {
  forgetNpcConversation,
  forgetPlayerEmote,
  forgetPlayerTutorial,
  setPlayerDungeonsCleared,
  setPlayerGameMode,
  setPlayerGodMode,
  setPlayerParty,
  setPlayerQuestLog,
  setPlayerSpawnPoints,
} from "../simulation";

export interface IRemovePlayerLogs {
  /** What they carried, for the server to persist for the character's next join. */
  logSnapshot: (snapshot: IPlayerStateSnapshot) => void;
  logBlockEdit: (entry: TBlockEditLogEntry) => void;
}

/** Take a leaving player out of the state, in place (throws for an invalid uid). */
export function removePlayer(
  state: ILorahworldServerGameState,
  uid: string,
  logs: IRemovePlayerLogs,
): void {
  if (typeof uid !== "string" || !isValidUuid(uid)) {
    throw new TypeError("Invalid user ID to remove from game!");
  }
  // What they carried goes to persistence before it leaves the state
  const snapshot: IPlayerStateSnapshot | null = snapshotPlayerState(state, uid);
  if (snapshot) {
    logs.logSnapshot(snapshot);
  }
  forgetPlayerTutorial(state, uid);
  forgetNpcConversation(state, uid);
  forgetPlayerEmote(state, uid);
  setPlayerDungeonsCleared(state, uid, []);
  setPlayerSpawnPoints(state, uid, []);
  setPlayerQuestLog(state, uid, { active: [], completed: [] });
  // A line out goes with its angler (everyone's client drops it with them)
  clearFishingLine(state, uid);
  if (state.latest_player_inputs) {
    delete state.latest_player_inputs[uid];
  }
  if (state.pending_player_inputs) {
    delete state.pending_player_inputs[uid];
  }
  delete state.player_resume_states[uid];
  delete state.player_positions[uid];
  delete state.player_spawn_locations[uid];
  delete state.player_scheduled_spawns[uid];
  delete state.player_states[uid];
  delete state.player_last_death[uid];
  delete state.player_character_ids[uid];
  delete state.player_character_names[uid];
  delete state.player_appearances[uid];
  delete state.player_inventories[uid];
  delete state.player_equipment[uid];
  forgetHeldItem(state, uid);
  delete state.player_stats[uid];
  delete state.player_skills[uid];
  setPlayerGodMode(state, uid, false);
  setPlayerParty(state, uid, null);
  setPlayerGameMode(state, uid, DEFAULT_GAME_MODE_ID);
  // A break in progress goes with the player; tell the room to clear the
  // cracks it was drawing for them
  const breaking = state.block_breaking[uid];
  if (breaking) {
    delete state.block_breaking[uid];
    logs.logBlockEdit({ kind: "blockBreakingStopped", position: breaking.position, by_uid: uid });
  }
  state.users = state.users.filter((u) => u !== uid);
}

export default removePlayer;
