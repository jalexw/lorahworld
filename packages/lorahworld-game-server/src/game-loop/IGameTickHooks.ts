// IGameTickHooks.ts
//
// Hooks can be defined that are run on each game tick iteration

import type {
  ILorahworldServerGameState,
  IPlayerStateSnapshot,
  IPortalContact,
  TAdminPlayerCommandResult,
  TDungeonLogEntry,
} from "@lorahworld/common/GameState";
import type { ChunkCoordinates } from "@lorahworld/common/ChunkCoordinates";
import type { TerrainDefinition } from "@lorahworld/common/Terrain";
import type { TPersistedBlockEdit, WorldBlockDefinition } from "@lorahworld/common/Blocks";

export interface IGameTickHooks {
  onStartTick?: (state: ILorahworldServerGameState) => void;
  // After processing inputs
  onFinishProcessInputs?: (state: ILorahworldServerGameState) => void;
  // After calculating new positions/states
  onFinishSimulate?: (state: ILorahworldServerGameState) => void;
  // After processing inputs, calculating new positions/states, and broadcasting all changes to clients
  onFinishTick?: (state: ILorahworldServerGameState) => void;
  // Whenever terrain for a chunk is generated for the first time
  // (e.g. to persist the freshly generated chunk to the database);
  // also carries the chunk's generated voxel blocks (trees etc.)
  onChunkTerrainGenerated?: (
    chunk: ChunkCoordinates,
    terrains: readonly TerrainDefinition[],
    blocks: readonly WorldBlockDefinition[],
  ) => void;
  // Whenever players placed/broke blocks this tick (e.g. to persist the
  // edits to the database); breaks merely begun or abandoned change nothing
  // on disk and are broadcast only
  onBlockEditsApplied?: (edits: readonly TPersistedBlockEdit[]) => void;
  // Whenever players left this tick: what each carried out (inventory,
  // stats, vitals, location), e.g. to persist for the character's next join
  onPlayerStateSnapshots?: (snapshots: readonly IPlayerStateSnapshot[]) => void;
  // Whenever living players are standing inside a portal block after this
  // tick's simulation (e.g. to move them to the portal's destination world).
  // Fired every tick they remain inside, so the consumer must deduplicate.
  onPortalContacts?: (contacts: readonly IPortalContact[]) => void;
  // Whenever admin per-player commands (heal, give item) were applied this
  // tick: one result per command, keyed by its request_id (e.g. to answer
  // the admin's acknowledgement on the main thread). Fired after the tick's
  // broadcast, so the command's effects reach clients before its answer.
  onAdminPlayerCommandResults?: (
    results: readonly TAdminPlayerCommandResult[],
  ) => void;
  // Whenever the dungeon steps recorded something this tick: a dungeon's
  // progress changing (e.g. to persist it), rifts to dungeons opening or
  // closing in an overworld (so the main thread knows which dungeons can
  // still be reached). Chat lines are broadcast, not handed here.
  onDungeonLog?: (entries: readonly TDungeonLogEntry[]) => void;
}
