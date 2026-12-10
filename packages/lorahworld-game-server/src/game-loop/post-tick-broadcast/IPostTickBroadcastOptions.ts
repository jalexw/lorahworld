// IPostTickBroadcastOptions.ts
//
// What the game tick hands the post-tick broadcast: the world's state as
// the tick left it, who came, went, spawned or crossed a chunk border, the
// logs drained from the builder, and the terrain queries to answer.

import type {
  ILorahworldServerGameState,
  TDungeonLogEntry,
  TTutorialLogEntry,
  TNpcLogEntry,
  TEmoteLogEntry,
  TSpawnPointLogEntry,
  TQuestLogEntry,
  TFishingLogEntry,
} from "@lorahworld/common/GameState";
import type { TCombatLogEntry } from "@lorahworld/common/Combat";
import type { TBlockEditLogEntry } from "@lorahworld/common/Blocks";
import type { TInventoryLogEntry } from "@lorahworld/common/Inventory";
import type { ChunkId } from "@lorahworld/common/ChunkCoordinates";
import type { LorahworldServerConfig } from "@lorahworld/common/LorahworldServerConfig";
import type { ILogger } from "@lorahworld/common/ILogger";
import type { StampedQueryTerrainRequest } from "@lorahworld/common/Terrain";
import type { TOnChunkTerrainGenerated } from "@lorahworld/common/TerrainMap";
import type { WorldId } from "@lorahworld/common/WorldDefinition";
import type { IGameTickStateBroadcaster } from "../IGameTickStateBroadcaster";
import type { TerrainQueryQueue } from "../terrain-queries";
import type { BroadcastInterest } from "../interest";

export interface IPostTickBroadcastOptions {
  broadcaster: IGameTickStateBroadcaster;
  state: ILorahworldServerGameState;
  config: LorahworldServerConfig;
  world_id: WorldId;
  // Unix timestamp (ms) the world's clock started at; world time is real time
  // elapsed since this epoch.
  world_time_epoch_ms: number;
  timestamp: number;
  logger: ILogger;

  // set of uids of players that joined the game server this tick
  justJoinedPlayers: Set<string>;
  // set of uids of players that were spawned into the game this tick
  justSpawnedPlayers: Set<string>;
  // set of uids of players that were removed from the game this tick
  justRemovedPlayers: Set<string>;
  // set of uids of players whose position crossed into a new chunk this
  // tick (includes players whose position appeared for the first time)
  playersWhoChangedChunks: Set<string>;
  // the chunk each player stood in before this tick (players with no
  // position then are absent): a crossing only pushes the chunks entering
  // range; absent = the whole square
  previousChunkIds?: ReadonlyMap<string, ChunkId>;
  // terrain queries received from clients since the last tick (uid-stamped
  // and admin-resolved by the socket layer)
  terrainQueries: readonly StampedQueryTerrainRequest[];
  // the chunks earlier ticks' queries still owe (the game loop's, kept
  // across ticks); unset = a fresh queue
  terrainQueryQueue?: TerrainQueryQueue;
  // milliseconds this tick may spend answering queries; unset = answer
  // everything owed this tick
  terrainQueryBudgetMs?: number;
  // who was in range of whom last tick, each player's range and the states
  // last sent (the game loop's, kept across ticks; see ../interest/); unset
  // = a fresh one, which takes everything in range as just come into it
  interest?: BroadcastInterest;
  // how far a player's client streams terrain, as its queries showed it
  // (in chunks); unset = the push radius alone
  reportedRange?: (uid: string) => number | undefined;
  // invoked whenever broadcasting requires generating a brand new chunk
  onChunkGenerated?: TOnChunkTerrainGenerated;
  // combat happenings from this tick (damage, projectiles, mob deaths)
  combatLog: readonly TCombatLogEntry[];
  // blocks placed/broken by players this tick, and breaks begun/abandoned
  blockEdits: readonly TBlockEditLogEntry[];
  // inventories that changed and dropped items that moved / vanished this
  // tick
  inventoryLog: readonly TInventoryLogEntry[];
  // dungeon happenings this tick (a dungeon's progress, rifts opening and
  // closing, lines for the chat); absent = none
  dungeonLog?: readonly TDungeonLogEntry[];
  // tutorial happenings this tick (players finishing a step or knocking a
  // training dummy down, lines for their chat); absent = none
  tutorialLog?: readonly TTutorialLogEntry[];
  // conversations with NPCs this tick (nodes shown, talks ended); absent =
  // none
  npcLog?: readonly TNpcLogEntry[];
  // emotes players acted out this tick; absent = none
  emoteLog?: readonly TEmoteLogEntry[];
  // players' spawn points made, lost or restored this tick; absent = none
  spawnPointLog?: readonly TSpawnPointLogEntry[];
  // fishing lines cast, biting, reeled in or lost this tick; absent = none
  fishingLog?: readonly TFishingLogEntry[];
  // quest logs changed and quest lines for players' chat this tick (joins
  // log one for each arrival); absent = none
  questLog?: readonly TQuestLogEntry[];
  // the terrain generator the world is stored with (optional; defaults to
  // config.default_terrain_generator)
  terrain_generator?: string;
}
