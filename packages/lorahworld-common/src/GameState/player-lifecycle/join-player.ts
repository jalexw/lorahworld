// join-player.ts
//
// A character joining a world: the join request checked, and the state given
// the player's records — what the character left with, or a fresh start —
// with the log entries that tell the clients.

import type { WorldJoinRequest } from "@/SocketEvents/JoinGameRequest";
import type { TInventoryLogEntry } from "@/Inventory/InventoryLogEntry";
import { DefaultCharacterAppearance } from "@/player";
import { DEFAULT_GAME_MODE_ID } from "@/GameModes/GameModeId";
import isValidUuid from "@/isValidUuid";
import type { ILorahworldServerGameState } from "../game-state-schema";
import type { PlayerResumeState } from "../PlayerResumeState";
import { restoreJoinRecords } from "../player-persistence";
import {
  getPlayerSpawnCellInWorld,
  setPlayerDungeonsCleared,
  setPlayerGameMode,
  setPlayerGodMode,
  setPlayerParty,
  setPlayerQuestLog,
  setPlayerSpawnPoints,
  startPlayerTutorial,
  type TQuestLogEntry,
  type TSpawnPointLogEntry,
} from "../simulation";

export interface IJoinPlayerLogs {
  logQuest: (entry: TQuestLogEntry) => void;
  logSpawnPoint: (entry: TSpawnPointLogEntry) => void;
  logInventory: (entry: TInventoryLogEntry) => void;
}

/** The joining uid, once the request is a join of a valid character; throws otherwise. */
export function validateJoinRequest(joinReq: WorldJoinRequest): string {
  if (joinReq.type !== "join") {
    throw new TypeError("Invalid request instance to join game! type !== 'join'");
  } else if (typeof joinReq.uid !== "string" || !isValidUuid(joinReq.uid)) {
    throw new TypeError("Invalid user ID to join game with!");
  } else if (
    typeof joinReq.character !== "object" ||
    !joinReq.character ||
    !isValidUuid(joinReq.character.character_id)
  ) {
    throw new TypeError("Invalid character to join game with!");
  }
  return joinReq.uid;
}

/**
 * The state with the player added, as a new top-level object for the caller
 * to store (throws if they are already in). A character comes back with what
 * they left with (see player-persistence.ts): their inventory, stats, worn
 * gear and skill progress as persisted, and the vitals / spot their first
 * spawn resumes from. A character that has never played starts with empty
 * pockets — items come from the world (mined blocks, drops), not from the
 * character sheet — wearing the basic clothes dyed their default colours,
 * and every stat at its base value. Stats survive death (they are keyed by
 * the player, not by the spawn); everything is dropped on leave.
 *
 * What the newcomer holds is started by the caller once the new state is
 * stored (see simulation/apply-held-items.ts `startHeldItem`).
 */
export function joinPlayer(
  state: ILorahworldServerGameState,
  joinReq: WorldJoinRequest,
  logs: IJoinPlayerLogs,
): ILorahworldServerGameState {
  const uid: string = validateJoinRequest(joinReq);
  const users: Set<string> = new Set(state.users);
  if (users.has(uid)) {
    throw new Error(`Player '${uid}' is already in the game!`);
  }
  users.add(uid);

  const appearance = joinReq.character.appearance ?? DefaultCharacterAppearance;
  const restored = restoreJoinRecords(joinReq.persisted_state, state.world, appearance);
  const player_resume_states: Record<string, PlayerResumeState> = {
    ...state.player_resume_states,
  };
  delete player_resume_states[uid];
  // A portal that names where to arrive (a dungeon's way out) wins over
  // the spot the character left from
  const resume: PlayerResumeState | null = joinReq.arrival_position
    ? { ...(restored.resume ?? {}), position: [...joinReq.arrival_position] }
    : restored.resume;
  if (resume) {
    player_resume_states[uid] = resume;
  }

  const joined: ILorahworldServerGameState = {
    ...state,
    users: [...users.values()],
    player_character_ids: { ...state.player_character_ids, [uid]: joinReq.character.character_id },
    player_character_names: { ...state.player_character_names, [uid]: joinReq.character.name },
    player_appearances: { ...state.player_appearances, [uid]: appearance },
    player_inventories: { ...state.player_inventories, [uid]: restored.inventory },
    player_equipment: { ...state.player_equipment, [uid]: restored.equipment },
    player_stats: { ...state.player_stats, [uid]: restored.stats },
    player_skills: { ...state.player_skills, [uid]: restored.skills },
    player_resume_states,
  };
  setPlayerGodMode(joined, uid, joinReq.god_mode === true);
  // The party they are in, which the main thread keeps across worlds
  setPlayerParty(joined, uid, joinReq.party_id ?? null);
  setPlayerGameMode(joined, uid, joinReq.game_mode ?? DEFAULT_GAME_MODE_ID);
  // In the tutorial, they pick up the step they left on (or start it)
  startPlayerTutorial(joined, uid, restored.tutorial);
  // The dungeons they have cleared, which the overworld's rifts ask after
  setPlayerDungeonsCleared(joined, uid, restored.dungeons_cleared);
  // Their quests — and the client hears its log on arrival
  setPlayerQuestLog(joined, uid, restored.quests);
  logs.logQuest({ kind: "questLogUpdated", uid });
  // The beds they sleep in — and, if one of them is here, they hear so
  setPlayerSpawnPoints(joined, uid, restored.spawn_points);
  const bed = getPlayerSpawnCellInWorld(joined, uid);
  if (bed) {
    logs.logSpawnPoint({ kind: "spawnPointUpdated", uid, position: bed, reason: "restored" });
  }
  logs.logInventory({ kind: "inventoryUpdated", uid });
  // Everyone in the world dresses the newcomer, and the newcomer dresses
  // everyone already there
  logs.logInventory({ kind: "equipmentUpdated", uid });
  for (const other of state.users) {
    logs.logInventory({ kind: "equipmentUpdated", uid: other, to_uid: uid });
  }
  return joined;
}

export default joinPlayer;
