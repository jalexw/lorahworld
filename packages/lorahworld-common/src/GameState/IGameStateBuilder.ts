import type { JoinGameRequest } from "@lorahworld/common/JoinGameRequest";
import type { ILorahworldServerGameState } from "./game-state-schema";
import type { ClientControlsInput } from "@lorahworld/common/ClientControlsInput";
import type { IGatherLivingAndDeadPlayersResult } from "./isPlayerAlive";
import type TerrainMap from "@/world/TerrainMap";
import type { LorahworldServerConfig } from "@/LorahworldServerConfig";

export interface IGameStateBuilder {
  exportState(): ILorahworldServerGameState;
  joinGame(joinReq: JoinGameRequest): void;
  leaveGame(username: string): void;
  schedulePlayerSpawn(username: string, time_ahead?: number | undefined): void;
  spawnPlayerFromSchedule(username: string): void;
  spawnPlayerImmediate(username: string): void;
  setLatestPlayerInputs(latest_updates: Map<string, ClientControlsInput>): void;
  clearPlayerInputs(players: string | readonly string[]): void;
  scheduleDeadPlayerSpawns(): void;
  applyScheduledPlayerSpawns(): void;
  gatherLivingAndDeadPlayers(): IGatherLivingAndDeadPlayersResult;
  respawn_time: number;
  updatePlayerPositions(): void;
  currentPlayers: Set<string>;
  terrain: TerrainMap;
  chunk_size: number;
  config: LorahworldServerConfig;
}
