import type { JoinGameRequest } from "@lorahworld/common/JoinGameRequest";
import type { ILorahworldServerGameState } from "./game-state-schema";
import type { ClientControlsInput } from "@lorahworld/common/ClientControlsInput";
import type { IGatherLivingAndDeadPlayersResult } from "./isPlayerAlive";

export interface IGameStateBuilder {
  exportState(): ILorahworldServerGameState;
  schedulePlayerSpawn(
    joinReq: JoinGameRequest,
    time_ahead: number | undefined,
  ): void;
  spawnPlayerFromSchedule(username: string): void;
  spawnPlayerImmediate(joinReq: JoinGameRequest): void;
  setLatestPlayerInputs(latest_updates: Map<string, ClientControlsInput>): void;
  clearPlayerInputs(players: string | readonly string[]): void;
  scheduleDeadPlayerSpawns(): void;
  applyScheduledPlayerSpawns(): void;
  gatherLivingAndDeadPlayers(): IGatherLivingAndDeadPlayersResult;
  respawn_time: number;
}
