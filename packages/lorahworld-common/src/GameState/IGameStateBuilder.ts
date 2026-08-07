import type { WorldJoinRequest } from "@lorahworld/common/JoinGameRequest";
import type { ILorahworldServerGameState } from "./game-state-schema";
import type { ClientControlsInput } from "@lorahworld/common/ClientControlsInput";
import type { MeleeAttackRequest } from "@/SocketEvents/MeleeAttackRequest";
import type { CastFireballRequest } from "@/SocketEvents/CastFireballRequest";
import type { TCombatLogEntry } from "@/Combat/CombatLogEntry";
import type { IGatherLivingAndDeadPlayersResult } from "./gatherLivingAndDeadPlayers";
import type TerrainMap from "@/Terrain/TerrainMap";
import type { LorahworldServerConfig } from "@/LorahworldServerConfig";

export interface IGameStateBuilder {
  exportState(): ILorahworldServerGameState;
  joinGame(joinReq: WorldJoinRequest): void;
  leaveGame(uid: string): void;
  schedulePlayerSpawn(uid: string, time_ahead?: number | undefined): void;
  spawnPlayerFromSchedule(uid: string): void;
  spawnPlayerImmediate(uid: string): void;
  setLatestPlayerInputs(latest_updates: Map<string, ClientControlsInput>): void;
  clearPlayerInputs(players: string | readonly string[]): void;
  scheduleDeadPlayerSpawns(): void;
  applyScheduledPlayerSpawns(): void;
  gatherLivingAndDeadPlayers(): IGatherLivingAndDeadPlayersResult;
  respawn_time: number;
  updatePlayerPositions(): void;
  applyMeleeAttack(attack: MeleeAttackRequest): void;
  applyCastFireball(cast: CastFireballRequest): void;
  regenerateMana(): void;
  updateMobs(): void;
  updateProjectiles(): void;
  maybeSpawnMobs(): void;
  drainCombatLog(): readonly TCombatLogEntry[];
  currentPlayers: Set<string>;
  terrain: TerrainMap;
  chunk_size: number;
  config: LorahworldServerConfig;
}
