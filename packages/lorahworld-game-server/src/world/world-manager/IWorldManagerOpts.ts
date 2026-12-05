// IWorldManagerOpts.ts
//
// What a host hands the WorldManager: the transport, the stores it loads
// joining characters from, the world runtime, and the hooks it calls back
// as worlds report portal contacts, rifts, closings and who plays where.

import type { WorldPerfReport } from "@lorahworld/common/Perf";
import type { DungeonTypeId } from "@lorahworld/common/Dungeons";
import type { LorahworldServerConfig } from "@lorahworld/common/LorahworldServerConfig";
import type { ILogger } from "@lorahworld/common/ILogger";
import type { IGameServer } from "@/transport/GameServerTransport";
import type { ICharacterStore } from "@/characters/ICharacterStore";
import type { ICharacterStateStore } from "@/characters/ICharacterStateStore";
import type { IPerfReportingConfig } from "@/utils/perf-config";
import type { IWorldHandleClosedSummary } from "../WorldHandle";
import type { IWorldRuntime } from "../world-runtime";
import type { ITutorialJoinPolicy } from "../tutorial-join-route";
import type { IPortalWorldSwapRequest } from "./world-swap";

export interface IWorldManagerOpts {
  server: IGameServer;
  config: LorahworldServerConfig;
  // The single world every socket joins (there is currently no way to choose).
  defaultWorldId: string;
  /**
   * The tutorial world, and whether new characters are sent into it (see
   * tutorial-join-route.ts). Unset: there is no tutorial at all — every
   * join lands as if it did not exist.
   */
  tutorial?: ITutorialJoinPolicy;
  runtime: IWorldRuntime;
  // Resolves the character a join request names (and enforces ownership).
  characters: ICharacterStore;
  // What the character carried out of their last world (inventory, stats,
  // vitals, location), handed to the worker with the join.
  characterStates: ICharacterStateStore;
  logger: ILogger;
  // Grace period after the last player leaves before the worker is torn down.
  idleShutdownMs?: number;
  /**
   * Invoked when a world worker reports players standing inside a portal
   * block. The handler (see WorldSwapController) verifies the destination
   * world exists and then calls back into `WorldManager.initiateWorldSwap` —
   * the indirection exists because the existence check needs the database,
   * which the manager never touches.
   */
  onPortalContact?: (contact: IPortalWorldSwapRequest) => void;
  /**
   * Invoked when rifts to dungeons opened or closed in a world (every rift
   * still open closes with its world), so the dungeon bookkeeping knows
   * which dungeon worlds can still be reached.
   */
  onDungeonPortals?: (
    world_id: string,
    opened: readonly { dungeon_world_id: string; dungeon_type_id: DungeonTypeId }[],
    closed: readonly string[],
  ) => void;
  /**
   * Invoked once a world's worker is gone and its writes have settled (it
   * emptied out, or was closed), e.g. to delete a cleared dungeon.
   */
  onWorldClosed?: (summary: IWorldHandleClosedSummary) => void;
  /**
   * Invoked whenever who is playing where changes — a socket joins a world
   * or leaves one (a world deleted under it included), or a player's game
   * mode changes (an unseen player's world is not listed) — so the server's
   * player list can be sent out again.
   */
  onPlayersChanged?: () => void;
  /**
   * The party a player is in (see parties/PartyController.ts, which keeps
   * the parties across worlds), handed to each world they join; unset
   * means nobody is in a party.
   */
  getPlayerPartyId?: (uid: string) => string | null;
  /** How world workers' game loop profilers report (unset = the defaults). */
  perf?: IPerfReportingConfig;
  /** Each world worker's game loop performance over each report window. */
  onPerfReport?: (report: WorldPerfReport) => void;
}
