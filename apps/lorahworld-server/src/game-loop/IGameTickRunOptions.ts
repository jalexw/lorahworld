import type { LorahworldServerConfig } from "@/utils/config";
import type { ILorahworldServerGameState } from "@lorahworld/common/GameState";
import type { IGameTickHooks } from "./IGameTickHooks";
import type { IGameTickStateBroadcaster } from "./IGameTickStateBroadcaster";
import type { ILogger } from "@lorahworld/common/ILogger";
import type { QueryTerrainRequest } from "@lorahworld/common/Terrain";
import type { WorldId } from "@lorahworld/common/WorldDefinition";
import type { PlayerAppearanceDefinition } from "@lorahworld/common/player";
import type { TGameTickInput } from "./TGameTickInput";

export interface IGameTickRunOptions {
  inputs: readonly TGameTickInput[];
  // Terrain queries received from clients since the last tick
  terrain_queries?: readonly QueryTerrainRequest[];
  server_config: LorahworldServerConfig;
  world_id: WorldId;
  broadcaster: IGameTickStateBroadcaster;
  state: ILorahworldServerGameState;
  player_appearances: Record<string, PlayerAppearanceDefinition>;
  player_usernames: Record<string, string>;
  logger: ILogger
  // Pass hooks that can run at specific points in the tick cycle
  hooks?: IGameTickHooks;
  // Enable additional debug logging or behaviour
  debug?: boolean;
}
