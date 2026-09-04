import type { ClientControlsInput } from "@/ClientControlsInput";
import type { JoinGameRequest } from "./JoinGameRequest";
import type { CreateCharacterRequest } from "./CreateCharacterRequest";
import type { UpdateCharacterAppearanceRequest } from "./UpdateCharacterAppearanceRequest";
import type { DeleteCharacterRequest } from "./DeleteCharacterRequest";
import type { QueryTerrainRequest } from "@/Terrain";
import type { WorldId } from "@/WorldDefinition";
import type { SendChatMessageRequest } from "./SendChatMessageRequest";
import type { MeleeAttackRequest } from "./MeleeAttackRequest";
import type { CastSpellRequest } from "./CastSpellRequest";
import type { PlaceBlockRequest } from "./PlaceBlockRequest";
import type { BreakBlockRequest } from "./BreakBlockRequest";
import type { MoveInventoryItemRequest } from "./MoveInventoryItemRequest";
import type { DropInventoryItemRequest } from "./DropInventoryItemRequest";
import type { SetTimeResponse } from "./SetTimeRequest";
import type { QueryWorldsResponse } from "./QueryWorldsRequest";
import type { DeleteWorldResponse } from "./DeleteWorldRequest";
import type { SwapWorldResponse } from "./SwapWorldRequest";

export interface ClientToServerEvents {
  playerJoin: (joinGameRequest: JoinGameRequest) => void;
  playerMove: (input: ClientControlsInput) => void;
  meleeAttack: (request: MeleeAttackRequest) => void;
  castSpell: (request: CastSpellRequest) => void;
  placeBlock: (request: PlaceBlockRequest) => void;
  breakBlock: (request: BreakBlockRequest) => void;
  /** Reorder the player's own inventory slots (inventory menu). */
  moveInventoryItem: (request: MoveInventoryItemRequest) => void;
  /** Throw items out of an inventory slot onto the ground. */
  dropInventoryItem: (request: DropInventoryItemRequest) => void;
  playerLeave: () => void;
  createCharacter: (request: CreateCharacterRequest) => void;
  updateCharacterAppearance: (request: UpdateCharacterAppearanceRequest) => void;
  deleteCharacter: (request: DeleteCharacterRequest) => void;
  queryMyCharacters: () => void;
  queryServerPlayerList: () => void;
  queryServerConfig: () => void;
  queryWorldPlayerList: (world: WorldId) => void;
  queryTerrain: (query: QueryTerrainRequest) => void;
  queryPlayer: (uid: string) => void;
  sendChatMessage: (request: SendChatMessageRequest) => void;
  /**
   * Latency probe used by the chat's /ping command: the server invokes the
   * acknowledgement immediately, so the caller's elapsed time is the
   * round-trip latency.
   */
  chatPing: (ack: () => void) => void;
  /**
   * Admin command: set the time of day. `daylight_cycle` is the phase to set,
   * in [0, 1] (0 = sunrise, 0.25 = noon, 0.5 = sunset, 0.75 = midnight), and
   * `world` names the world to set it in — leaving it unset (undefined) sets
   * every world on the server. The clock keeps running from the new time.
   *
   * Refused (with a reason on the acknowledgement) for players that are not
   * listed in the server's admins table. The acknowledgement is part of the
   * signature so Socket.IO can time it out; the server tolerates a client that
   * omits it.
   */
  setTime: (
    daylight_cycle: number,
    world: WorldId | undefined,
    ack: (response: SetTimeResponse) => void,
  ) => void;
  /**
   * Admin command: list every world stored on the server, with creation time
   * and a snapshot of live state (loaded? how many players?). Answered through
   * the acknowledgement — a refusal with a reason for players that are not
   * listed in the server's admins table.
   */
  queryWorlds: (ack: (response: QueryWorldsResponse) => void) => void;
  /**
   * Admin command: permanently delete the named world — terrain and blocks
   * included — kicking any players currently in it back to the lobby (each
   * receives a `worldDeleted` event). Deleting the server's default world
   * re-creates it from scratch with the currently configured default terrain
   * generator, so the server always keeps a world for joins to land in.
   * Answered through the acknowledgement — a refusal with a reason for
   * players that are not listed in the server's admins table.
   */
  deleteWorld: (
    world: WorldId,
    ack: (response: DeleteWorldResponse) => void,
  ) => void;
  /**
   * Admin command: move the requesting player into the named world. The
   * server records a pending destination and answers through the
   * acknowledgement; the actual move happens when the client, prompted by
   * the `worldSwapped` event, leaves and rejoins. A world that does not
   * exist yet is refused unless `create` is set, in which case it is
   * created from scratch (default terrain generator, fresh clock) when the
   * swap lands. Refused (with a reason on the acknowledgement) for players
   * that are not listed in the server's admins table.
   */
  swapWorld: (
    world: WorldId,
    create: boolean | undefined,
    ack: (response: SwapWorldResponse) => void,
  ) => void;
}
