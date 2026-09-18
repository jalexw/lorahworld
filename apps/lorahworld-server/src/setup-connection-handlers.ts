// setup-connection-handlers.ts
//
// Wires Socket.IO connections to the WorldManager. Each socket's events are
// validated and then routed to the worker for the world it belongs to. (This
// replaces the old single in-process game loop wiring.)
//
// Character management (list/create/update appearance) is handled here on the
// main thread because it needs database access, which world workers never
// have.

import { log, error, verbose } from "@/utils/logger";
import type { ClientControlsInput } from "@lorahworld/common/ClientControlsInput";
import {
  createJoinGameRequestSchema,
  type JoinGameRequest,
} from "@lorahworld/common/JoinGameRequest";
import {
  createCreateCharacterRequestSchema,
  createDeleteCharacterRequestSchema,
  createSendChatMessageRequestSchema,
  createUpdateCharacterAppearanceRequestSchema,
  createMeleeAttackRequestSchema,
  createCastSpellRequestSchema,
  createPlaceBlockRequestSchema,
  createStartBreakingBlockRequestSchema,
  createStopBreakingBlockRequestSchema,
  createMoveInventoryItemRequestSchema,
  createDropInventoryItemRequestSchema,
  createConsumeInventoryItemRequestSchema,
  createSuicideRequestSchema,
  createSetTimeRequestSchema,
  createSetWeatherRequestSchema,
  createSetMobSpawningRequestSchema,
  createSetInventoryOnDeathRequestSchema,
  createDeleteWorldRequestSchema,
  createSwapWorldRequestSchema,
  createHealPlayerRequestSchema,
  createGiveItemRequestSchema,
  type CreateCharacterRequest,
  type DeleteCharacterRequest,
  type SendChatMessageRequest,
  type UpdateCharacterAppearanceRequest,
  type MeleeAttackRequest,
  type CastSpellRequest,
  type PlaceBlockRequest,
  type StartBreakingBlockRequest,
  type StopBreakingBlockRequest,
  type MoveInventoryItemRequest,
  type DropInventoryItemRequest,
  type ConsumeInventoryItemRequest,
  type SuicideRequest,
  type SetTimeResponse,
  type SetWeatherResponse,
  type SetMobSpawningResponse,
  type SetInventoryOnDeathResponse,
  type QueryWorldsResponse,
  type WorldOverview,
  type DeleteWorldResponse,
  type SwapWorldResponse,
  type HealPlayerRequest,
  type HealPlayerResponse,
  type GiveItemRequest,
  type GiveItemResponse,
} from "@lorahworld/common/SocketEvents";
import { DefaultCharacterAppearance, type Character } from "@lorahworld/common/player";
import {
  createQueryTerrainRequestSchema,
  type QueryTerrainRequest,
} from "@lorahworld/common/Terrain";
import type { LorahworldServerConfig } from "@lorahworld/common/LorahworldServerConfig";
import type { AnnounceServerPlayerListEvent } from "@lorahworld/common/SocketEvents";
import {
  isValidMobSpawningSetting,
  MOB_SPAWNING_SETTINGS,
  isValidInventoryOnDeathSetting,
  INVENTORY_ON_DEATH_SETTINGS,
  type WorldDefinition,
  type WorldId,
} from "@lorahworld/common/WorldDefinition";
import { normalizeDaylightCyclePhase } from "@lorahworld/common/WorldTime";
import { z } from "zod";
import type LorahworldServer from "./lorahworld-server";
import type { WorldManager } from "./world/WorldManager";
import type { ICharacterStore } from "./characters/ICharacterStore";
import type { IAdminStore } from "./admin/IAdminStore";
import type { IWorldTimeController } from "./admin/WorldTimeController";
import type { IWorldWeatherController } from "@/admin/WorldWeatherController";
import type { IWorldMobSpawningController } from "@/admin/WorldMobSpawningController";
import type { IWorldInventoryOnDeathController } from "@/admin/WorldInventoryOnDeathController";
import { isValidWeatherCondition, WEATHER_CONDITIONS } from "@lorahworld/common/Atmosphere";
import type {
  IWorldDeletionController,
  IWorldDeletionResult,
} from "./admin/WorldDeletionController";
import type {
  IWorldSwapController,
  TPortalPlacementVerdict,
} from "./world/WorldSwapController";
import type { IAdminPlayerCommandController } from "./admin/AdminPlayerCommandController";
import { CharacterNameTakenError } from "@/db/queries/characters/createCharacter";

const joinGameRequestSchema = createJoinGameRequestSchema(z);
const createCharacterRequestSchema = createCreateCharacterRequestSchema(z);
const updateCharacterAppearanceRequestSchema =
  createUpdateCharacterAppearanceRequestSchema(z);
const deleteCharacterRequestSchema = createDeleteCharacterRequestSchema(z);
const queryTerrainRequestSchema = createQueryTerrainRequestSchema(z);
const sendChatMessageRequestSchema = createSendChatMessageRequestSchema(z);
const meleeAttackRequestSchema = createMeleeAttackRequestSchema(z);
const castSpellRequestSchema = createCastSpellRequestSchema(z);
const placeBlockRequestSchema = createPlaceBlockRequestSchema(z);
const startBreakingBlockRequestSchema =
  createStartBreakingBlockRequestSchema(z);
const stopBreakingBlockRequestSchema = createStopBreakingBlockRequestSchema(z);
const moveInventoryItemRequestSchema = createMoveInventoryItemRequestSchema(z);
const dropInventoryItemRequestSchema = createDropInventoryItemRequestSchema(z);
const consumeInventoryItemRequestSchema = createConsumeInventoryItemRequestSchema(z);
const suicideRequestSchema = createSuicideRequestSchema(z);
const setTimeRequestSchema = createSetTimeRequestSchema(z);
const setWeatherRequestSchema = createSetWeatherRequestSchema(z);
const setMobSpawningRequestSchema = createSetMobSpawningRequestSchema(z);
const setInventoryOnDeathRequestSchema = createSetInventoryOnDeathRequestSchema(z);
const deleteWorldRequestSchema = createDeleteWorldRequestSchema(z);
const swapWorldRequestSchema = createSwapWorldRequestSchema(z);
const healPlayerRequestSchema = createHealPlayerRequestSchema(z);
const giveItemRequestSchema = createGiveItemRequestSchema(z);

/**
 * One entry per authenticated user currently connected to the server; a
 * socket that joined a world contributes its character, a socket still in the
 * lobby contributes a bare uid. Every entry is flagged with whether that user
 * is an admin, which the lobby renders as a badge next to their name.
 *
 * Admin status is read once per list (rather than per connected user) so the
 * uncached DbAdminStore runs a single query no matter how busy the server is.
 */
async function buildServerPlayerList(
  server: LorahworldServer,
  worlds: WorldManager,
  admins: IAdminStore,
): Promise<AnnounceServerPlayerListEvent> {
  type PlayerEntry = AnnounceServerPlayerListEvent["players"][number];
  const adminUids = new Set<string>(await admins.list());
  const players = new Map<string, PlayerEntry>();
  for (const connected of server.of("/").sockets.values()) {
    const uid: string | undefined = connected.data.uid;
    if (!uid) {
      continue;
    }
    const is_admin: boolean = adminUids.has(uid);
    const character = worlds.getSocketCharacter(connected.id);
    if (character) {
      players.set(uid, {
        uid,
        character_id: character.character_id,
        character_name: character.character_name,
        character_appearance: character.character_appearance,
        is_admin,
      });
    } else if (!players.has(uid)) {
      players.set(uid, { uid, is_admin });
    }
  }
  return {
    type: "serverPlayerList",
    server_timestamp: Date.now(),
    players: [...players.values()],
  };
}

/**
 * Shape a healPlayer / giveItem request for its strict schema: a missing
 * request (the client sent only the acknowledgement) reads as an empty
 * one, and a null / undefined target (an explicit undefined survives as
 * null through some serializers) is dropped rather than rejected.
 */
function normalizeAdminPlayerCommandRequest(request: unknown): unknown {
  if (request === undefined || typeof request === "function") {
    return {};
  }
  if (typeof request !== "object" || request === null) {
    return request;
  }
  const { target, ...rest } = request as Record<string, unknown>;
  return target === undefined || target === null ? rest : { ...rest, target };
}

export interface ISetupConnectionHandlersOpts {
  server: LorahworldServer;
  worlds: WorldManager;
  characters: ICharacterStore;
  /** Decides who may run privileged commands (e.g. setTime). */
  admins: IAdminStore;
  /** Applies the admin setTime command (persistence + live worlds). */
  worldTime: IWorldTimeController;
  /** Applies the admin setWeather command (live worlds only). */
  worldWeather: IWorldWeatherController;
  /** Applies the admin setMobSpawning command (persistence + live worlds). */
  worldMobSpawning: IWorldMobSpawningController;
  /** Applies the admin setInventoryOnDeath command (persistence + live worlds). */
  worldInventoryOnDeath: IWorldInventoryOnDeathController;
  /** Applies the admin deleteWorld command (kick + delete + regenerate). */
  worldDeletion: IWorldDeletionController;
  /** Applies the admin swapWorld command and gates portal placement. */
  worldSwap: IWorldSwapController;
  /** Applies the admin healPlayer / giveItem commands. */
  adminPlayerCommands: IAdminPlayerCommandController;
  /** Lists every stored world, for the admin queryWorlds command. */
  listWorlds: () => Promise<readonly WorldDefinition[]>;
  /**
   * Public (wire-safe) config, already stripped of server-only flags — see
   * toPublicServerConfig in utils/config.ts.
   */
  config: LorahworldServerConfig;
}

export default function setupConnectionHandlers({
  server,
  worlds,
  characters,
  admins,
  worldTime,
  worldWeather,
  worldMobSpawning,
  worldInventoryOnDeath,
  worldDeletion,
  worldSwap,
  adminPlayerCommands,
  listWorlds,
  config,
}: ISetupConnectionHandlersOpts): void {
  verbose("Setting up server connection handlers...");

  server.on("connection", (socket) => {
    log(`Game socket connected: '${socket.id}'`);

    socket.on("queryServerConfig", (): void => {
      socket.emit("serverConfig", {
        type: "serverConfig",
        server_timestamp: Date.now(),
        config,
      });
    });

    socket.on("queryServerPlayerList", (): void => {
      buildServerPlayerList(server, worlds, admins)
        .then((playerList: AnnounceServerPlayerListEvent): void => {
          socket.emit("serverPlayerList", playerList);
        })
        .catch((e: unknown) => {
          error(
            `Error handling queryServerPlayerList: ${e instanceof Error ? e.message : String(e)}`,
          );
        });
    });

    socket.on("playerJoin", (joinReq: JoinGameRequest) => {
      const parsed = joinGameRequestSchema.safeParse(joinReq);
      if (!parsed.success) {
        error(
          `Received invalid request to join game from socket '${socket.id}'`,
        );
        return;
      }
      const uid: string = parsed.data.uid;

      // The auth middleware bound the authenticated uid to socket.data.uid.
      // Refuse the join if the client claims a different identity.
      const authenticatedUid: string | undefined = socket.data.uid;
      if (!authenticatedUid || authenticatedUid !== uid) {
        error(
          `Rejecting playerJoin from socket '${socket.id}': requested uid '${uid}' does not match authenticated uid '${authenticatedUid ?? "<none>"}'.`,
        );
        socket.emit("joinRejected", {
          reason: "Requested uid does not match the authenticated user.",
        });
        return;
      }

      log(
        `Player '${uid}' is attempting to join the game with character '${parsed.data.character_id}'! (socket ID: ${socket.id})`,
      );
      worlds.join(socket, parsed.data).catch((e: unknown) => {
        error(
          `Error handling playerJoin: ${e instanceof Error ? e.message : String(e)}`,
        );
      });
    });

    socket.on("queryMyCharacters", (): void => {
      const uid: string | undefined = socket.data.uid;
      if (!uid) {
        error(
          `Ignoring queryMyCharacters from socket '${socket.id}': no authenticated uid.`,
        );
        return;
      }
      characters
        .listForUser(uid)
        .then((myCharacters: readonly Character[]): void => {
          socket.emit("myCharacters", {
            type: "myCharacters",
            characters: myCharacters,
          });
        })
        .catch((e: unknown) => {
          error(
            `Error handling queryMyCharacters: ${e instanceof Error ? e.message : String(e)}`,
          );
        });
    });

    socket.on("createCharacter", (request: CreateCharacterRequest): void => {
      const uid: string | undefined = socket.data.uid;
      if (!uid) {
        error(
          `Ignoring createCharacter from socket '${socket.id}': no authenticated uid.`,
        );
        return;
      }
      const parsed = createCharacterRequestSchema.safeParse(request);
      if (!parsed.success) {
        error(
          `Received invalid createCharacter request from socket '${socket.id}'`,
        );
        socket.emit("characterActionRejected", {
          type: "characterActionRejected",
          action: "createCharacter",
          reason: "Invalid character creation request.",
        });
        return;
      }
      characters
        .create({
          owner_uid: uid,
          name: parsed.data.name,
          appearance: parsed.data.appearance ?? DefaultCharacterAppearance,
        })
        .then((character: Character): void => {
          log(
            `Player '${uid}' created character '${character.name}' ('${character.character_id}').`,
          );
          socket.emit("characterCreated", {
            type: "characterCreated",
            character,
          });
        })
        .catch((e: unknown): void => {
          if (e instanceof CharacterNameTakenError) {
            socket.emit("characterActionRejected", {
              type: "characterActionRejected",
              action: "createCharacter",
              reason: `Character name '${parsed.data.name}' is already taken!`,
            });
            return;
          }
          error(
            `Error handling createCharacter: ${e instanceof Error ? e.message : String(e)}`,
          );
          socket.emit("characterActionRejected", {
            type: "characterActionRejected",
            action: "createCharacter",
            reason: "Failed to create character.",
          });
        });
    });

    socket.on(
      "updateCharacterAppearance",
      (request: UpdateCharacterAppearanceRequest): void => {
        const uid: string | undefined = socket.data.uid;
        if (!uid) {
          error(
            `Ignoring updateCharacterAppearance from socket '${socket.id}': no authenticated uid.`,
          );
          return;
        }
        const parsed = updateCharacterAppearanceRequestSchema.safeParse(request);
        if (!parsed.success) {
          error(
            `Received invalid updateCharacterAppearance request from socket '${socket.id}'`,
          );
          socket.emit("characterActionRejected", {
            type: "characterActionRejected",
            action: "updateCharacterAppearance",
            reason: "Invalid appearance update request.",
          });
          return;
        }
        characters
          .updateAppearance({
            character_id: parsed.data.character_id,
            owner_uid: uid,
            appearance: parsed.data.appearance,
          })
          .then((character: Character | null): void => {
            if (!character) {
              socket.emit("characterActionRejected", {
                type: "characterActionRejected",
                action: "updateCharacterAppearance",
                reason:
                  "Character does not exist or does not belong to the authenticated user.",
              });
              return;
            }
            socket.emit("characterUpdated", {
              type: "characterUpdated",
              character,
            });
          })
          .catch((e: unknown): void => {
            error(
              `Error handling updateCharacterAppearance: ${e instanceof Error ? e.message : String(e)}`,
            );
            socket.emit("characterActionRejected", {
              type: "characterActionRejected",
              action: "updateCharacterAppearance",
              reason: "Failed to update character appearance.",
            });
          });
      },
    );

    socket.on("deleteCharacter", (request: DeleteCharacterRequest): void => {
      const uid: string | undefined = socket.data.uid;
      if (!uid) {
        error(
          `Ignoring deleteCharacter from socket '${socket.id}': no authenticated uid.`,
        );
        return;
      }
      const parsed = deleteCharacterRequestSchema.safeParse(request);
      if (!parsed.success) {
        error(
          `Received invalid deleteCharacter request from socket '${socket.id}'`,
        );
        socket.emit("characterActionRejected", {
          type: "characterActionRejected",
          action: "deleteCharacter",
          reason: "Invalid character deletion request.",
        });
        return;
      }
      const character_id: string = parsed.data.character_id;

      // Refuse to delete a character that is currently playing in a world
      // (from this socket or any other connected one).
      for (const connected of server.of("/").sockets.values()) {
        const joined = worlds.getSocketCharacter(connected.id);
        if (joined?.character_id === character_id) {
          socket.emit("characterActionRejected", {
            type: "characterActionRejected",
            action: "deleteCharacter",
            reason: "Character is currently in game. Leave the game first.",
          });
          return;
        }
      }

      characters
        .delete({ character_id, owner_uid: uid })
        .then((character: Character | null): void => {
          if (!character) {
            socket.emit("characterActionRejected", {
              type: "characterActionRejected",
              action: "deleteCharacter",
              reason:
                "Character does not exist or does not belong to the authenticated user.",
            });
            return;
          }
          log(
            `Player '${uid}' deleted character '${character.name}' ('${character.character_id}').`,
          );
          socket.emit("characterDeleted", {
            type: "characterDeleted",
            character,
          });
        })
        .catch((e: unknown): void => {
          error(
            `Error handling deleteCharacter: ${e instanceof Error ? e.message : String(e)}`,
          );
          socket.emit("characterActionRejected", {
            type: "characterActionRejected",
            action: "deleteCharacter",
            reason: "Failed to delete character.",
          });
        });
    });

    socket.on("playerMove", (input: ClientControlsInput) => {
      try {
        worlds.move(socket.id, input);
      } catch (e: unknown) {
        console.error("Error handling playerMove:", e);
      }
    });

    socket.on("meleeAttack", (request: MeleeAttackRequest): void => {
      const parsed = meleeAttackRequestSchema.safeParse(request);
      if (!parsed.success) {
        error(`Received invalid meleeAttack request from socket '${socket.id}'`);
        return;
      }
      try {
        // WorldManager stamps the uid from the socket's world association
        worlds.meleeAttack(socket.id, parsed.data);
      } catch (e: unknown) {
        error(
          `Error handling meleeAttack: ${e instanceof Error ? e.message : String(e)}`,
        );
      }
    });

    socket.on("castSpell", (request: CastSpellRequest): void => {
      const parsed = castSpellRequestSchema.safeParse(request);
      if (!parsed.success) {
        error(`Received invalid castSpell request from socket '${socket.id}'`);
        return;
      }
      try {
        // WorldManager stamps the uid from the socket's world association
        worlds.castSpell(socket.id, parsed.data);
      } catch (e: unknown) {
        error(
          `Error handling castSpell: ${e instanceof Error ? e.message : String(e)}`,
        );
      }
    });

    socket.on("placeBlock", (request: PlaceBlockRequest): void => {
      const parsed = placeBlockRequestSchema.safeParse(request);
      if (!parsed.success) {
        error(`Received invalid placeBlock request from socket '${socket.id}'`);
        return;
      }
      // A portal placement is gated here (only the main thread can reach the
      // database): its destination world must exist and must not be the world
      // it is placed in, so a freshly placed portal always works. Refusals
      // just drop the request — the client's optimistic edit rolls back, the
      // same as any other ineffective placement.
      const portal_destination: string | undefined =
        parsed.data.portal_destination;
      if (parsed.data.block_type === "PORTAL" && portal_destination) {
        worldSwap
          .canPlacePortal({
            socket_id: socket.id,
            destination: portal_destination,
          })
          .then((verdict: TPortalPlacementVerdict): void => {
            if (!verdict.ok) {
              log(
                `Refusing portal placement from socket '${socket.id}': ${verdict.reason}`,
              );
              return;
            }
            worlds.placeBlock(socket.id, parsed.data);
          })
          .catch((e: unknown): void => {
            error(
              `Error handling portal placeBlock: ${e instanceof Error ? e.message : String(e)}`,
            );
          });
        return;
      }
      try {
        // WorldManager stamps the uid from the socket's world association
        worlds.placeBlock(socket.id, parsed.data);
      } catch (e: unknown) {
        error(
          `Error handling placeBlock: ${e instanceof Error ? e.message : String(e)}`,
        );
      }
    });

    socket.on(
      "startBreakingBlock",
      (request: StartBreakingBlockRequest): void => {
        const parsed = startBreakingBlockRequestSchema.safeParse(request);
        if (!parsed.success) {
          error(
            `Received invalid startBreakingBlock request from socket '${socket.id}'`,
          );
          return;
        }
        try {
          // WorldManager stamps the uid from the socket's world association
          worlds.startBreakingBlock(socket.id, parsed.data);
        } catch (e: unknown) {
          error(
            `Error handling startBreakingBlock: ${e instanceof Error ? e.message : String(e)}`,
          );
        }
      },
    );

    socket.on(
      "stopBreakingBlock",
      (request: StopBreakingBlockRequest): void => {
        const parsed = stopBreakingBlockRequestSchema.safeParse(request);
        if (!parsed.success) {
          error(
            `Received invalid stopBreakingBlock request from socket '${socket.id}'`,
          );
          return;
        }
        try {
          worlds.stopBreakingBlock(socket.id, parsed.data);
        } catch (e: unknown) {
          error(
            `Error handling stopBreakingBlock: ${e instanceof Error ? e.message : String(e)}`,
          );
        }
      },
    );

    socket.on(
      "moveInventoryItem",
      (request: MoveInventoryItemRequest): void => {
        const parsed = moveInventoryItemRequestSchema.safeParse(request);
        if (!parsed.success) {
          error(
            `Received invalid moveInventoryItem request from socket '${socket.id}'`,
          );
          return;
        }
        try {
          // WorldManager stamps the uid from the socket's world association,
          // so a player can only ever reorder their own inventory
          worlds.moveInventoryItem(socket.id, parsed.data);
        } catch (e: unknown) {
          error(
            `Error handling moveInventoryItem: ${e instanceof Error ? e.message : String(e)}`,
          );
        }
      },
    );

    socket.on(
      "dropInventoryItem",
      (request: DropInventoryItemRequest): void => {
        const parsed = dropInventoryItemRequestSchema.safeParse(request);
        if (!parsed.success) {
          error(
            `Received invalid dropInventoryItem request from socket '${socket.id}'`,
          );
          return;
        }
        try {
          // WorldManager stamps the uid from the socket's world association
          worlds.dropInventoryItem(socket.id, parsed.data);
        } catch (e: unknown) {
          error(
            `Error handling dropInventoryItem: ${e instanceof Error ? e.message : String(e)}`,
          );
        }
      },
    );

    socket.on(
      "consumeInventoryItem",
      (request: ConsumeInventoryItemRequest): void => {
        const parsed = consumeInventoryItemRequestSchema.safeParse(request);
        if (!parsed.success) {
          error(
            `Received invalid consumeInventoryItem request from socket '${socket.id}'`,
          );
          return;
        }
        try {
          // WorldManager stamps the uid from the socket's world association
          worlds.consumeInventoryItem(socket.id, parsed.data);
        } catch (e: unknown) {
          error(
            `Error handling consumeInventoryItem: ${e instanceof Error ? e.message : String(e)}`,
          );
        }
      },
    );

    socket.on("suicide", (request: SuicideRequest): void => {
      const parsed = suicideRequestSchema.safeParse(request);
      if (!parsed.success) {
        error(`Received invalid suicide request from socket '${socket.id}'`);
        return;
      }
      try {
        // WorldManager stamps the uid from the socket's world association,
        // so a player can only ever kill their own character
        worlds.suicide(socket.id, parsed.data);
      } catch (e: unknown) {
        error(
          `Error handling suicide: ${e instanceof Error ? e.message : String(e)}`,
        );
      }
    });

    socket.on("queryTerrain", (query: QueryTerrainRequest): void => {
      const parsed = queryTerrainRequestSchema.safeParse(query);
      if (!parsed.success) {
        error(`Received invalid terrain query from socket '${socket.id}'`);
        return;
      }
      // Admins may query terrain anywhere; everyone else is clamped to the
      // chunks around their own position (config.client_max_render_distance)
      // by the game loop. Resolved here because only the main thread can
      // reach the admin store.
      const uid: string | undefined = socket.data.uid;
      const isAdminPromise: Promise<boolean> = uid
        ? admins.isAdmin(uid)
        : Promise.resolve(false);
      isAdminPromise
        .catch((): boolean => false)
        .then((isAdmin: boolean): void => {
          try {
            worlds.queryTerrain(socket.id, parsed.data, isAdmin);
          } catch (e: unknown) {
            error(
              `Error handling queryTerrain: ${e instanceof Error ? e.message : String(e)}`,
            );
          }
        });
    });

    socket.on("sendChatMessage", (request: SendChatMessageRequest): void => {
      const uid: string | undefined = socket.data.uid;
      if (!uid) {
        error(
          `Ignoring sendChatMessage from socket '${socket.id}': no authenticated uid.`,
        );
        return;
      }
      const parsed = sendChatMessageRequestSchema.safeParse(request);
      if (!parsed.success) {
        error(
          `Received invalid sendChatMessage request from socket '${socket.id}'`,
        );
        return;
      }
      // Chat messages are attributed to the sender's character, so a socket
      // that has not joined a world (still in the lobby) cannot chat.
      const character = worlds.getSocketCharacter(socket.id);
      if (!character) {
        error(
          `Ignoring sendChatMessage from socket '${socket.id}': player '${uid}' has not joined a world.`,
        );
        return;
      }
      log(`[chat] <${character.character_name}> ${parsed.data.message}`);
      server.emit("chatMessage", {
        type: "chatMessage",
        server_timestamp: Date.now(),
        uid,
        character_id: character.character_id,
        character_name: character.character_name,
        message: parsed.data.message,
      });
    });

    // Latency probe for the chat's /ping command: acknowledge immediately so
    // the client's elapsed time is the round-trip latency.
    socket.on("chatPing", (ack: () => void): void => {
      if (typeof ack !== "function") {
        error(
          `Ignoring chatPing from socket '${socket.id}': no acknowledgement callback.`,
        );
        return;
      }
      ack();
    });

    // Admin command: set the time of day in one world, or in every world when
    // no world is named. Two wire quirks are absorbed here: Socket.IO strips a
    // trailing acknowledgement callback off the emitted arguments (so a client
    // that sends the callback in place of the world id lands it in `world`),
    // and JSON turns an explicitly-passed `undefined` world into `null`.
    socket.on(
      "setTime",
      (
        daylight_cycle: number,
        world?: WorldId | null | ((response: SetTimeResponse) => void),
        maybeAck?: (response: SetTimeResponse) => void,
      ): void => {
        const ack: ((response: SetTimeResponse) => void) | undefined =
          typeof world === "function" ? world : maybeAck;
        // Anything else (including junk) is left for the schema to reject
        // rather than being silently read as "every world".
        const world_id: WorldId | undefined =
          world === undefined || world === null || typeof world === "function"
            ? undefined
            : world;
        const respond = (response: SetTimeResponse): void => {
          if (typeof ack === "function") {
            ack(response);
          }
        };

        const uid: string | undefined = socket.data.uid;
        if (!uid) {
          error(`Ignoring setTime from socket '${socket.id}': no authenticated uid.`);
          respond({ ok: false, reason: "Not authenticated." });
          return;
        }

        const parsed = setTimeRequestSchema.safeParse({
          daylight_cycle,
          // `strict()` refuses an explicit undefined key, so only pass it when set
          ...(world_id === undefined ? {} : { world: world_id }),
        });
        if (!parsed.success) {
          error(`Received invalid setTime request from socket '${socket.id}'`);
          respond({
            ok: false,
            reason:
              "Invalid setTime request: the daylight cycle must be a number between 0 and 1.",
          });
          return;
        }

        admins
          .isAdmin(uid)
          .then(async (isAdmin: boolean): Promise<void> => {
            if (!isAdmin) {
              log(
                `Refusing setTime from player '${uid}': they are not an admin.`,
              );
              respond({
                ok: false,
                reason: "Only admins can set the time.",
              });
              return;
            }
            const updated: readonly WorldDefinition[] =
              await worldTime.setWorldTime({
                daylight_cycle: parsed.data.daylight_cycle,
                world: parsed.data.world ?? null,
                admin_uid: uid,
              });
            if (updated.length === 0) {
              respond({
                ok: false,
                reason: parsed.data.world
                  ? `Unknown world '${parsed.data.world}'.`
                  : "There are no worlds to set the time in.",
              });
              return;
            }
            respond({
              ok: true,
              // The phase actually stored, so an accepted 1 is reported as the
              // 0 (sunrise) it wraps around to.
              daylight_cycle: normalizeDaylightCyclePhase(
                parsed.data.daylight_cycle,
              ),
              worlds: updated.map((updatedWorld): WorldId => updatedWorld.id),
            });
          })
          .catch((e: unknown): void => {
            error(
              `Error handling setTime: ${e instanceof Error ? e.message : String(e)}`,
            );
            respond({ ok: false, reason: "Failed to set the time." });
          });
      },
    );

    // Admin command: switch a world's weather (or every loaded world's when
    // none is named). Weather is live state, so unloaded worlds are simply
    // reported as such, and a world whose atmosphere cannot have the
    // condition is skipped and named in the acknowledgement. Absorbs the
    // same wire quirks as setTime (ack in the world's place, null for an
    // explicit undefined).
    socket.on(
      "setWeather",
      (
        weather: string,
        world?: WorldId | null | ((response: SetWeatherResponse) => void),
        maybeAck?: (response: SetWeatherResponse) => void,
      ): void => {
        const ack: ((response: SetWeatherResponse) => void) | undefined =
          typeof world === "function" ? world : maybeAck;
        const world_id: WorldId | undefined =
          world === undefined || world === null || typeof world === "function"
            ? undefined
            : world;
        const respond = (response: SetWeatherResponse): void => {
          if (typeof ack === "function") {
            ack(response);
          }
        };

        const uid: string | undefined = socket.data.uid;
        if (!uid) {
          error(`Ignoring setWeather from socket '${socket.id}': no authenticated uid.`);
          respond({ ok: false, reason: "Not authenticated." });
          return;
        }

        const parsed = setWeatherRequestSchema.safeParse({
          weather,
          // `strict()` refuses an explicit undefined key, so only pass it when set
          ...(world_id === undefined ? {} : { world: world_id }),
        });
        if (!parsed.success) {
          error(`Received invalid setWeather request from socket '${socket.id}'`);
          respond({
            ok: false,
            reason:
              typeof weather === "string" && !isValidWeatherCondition(weather)
                ? `Unknown weather '${weather}': expected one of ${WEATHER_CONDITIONS.join(", ")}.`
                : "Invalid setWeather request.",
          });
          return;
        }

        admins
          .isAdmin(uid)
          .then((isAdmin: boolean): void => {
            if (!isAdmin) {
              log(
                `Refusing setWeather from player '${uid}': they are not an admin.`,
              );
              respond({
                ok: false,
                reason: "Only admins can set the weather.",
              });
              return;
            }
            const result = worldWeather.setWorldWeather({
              weather: parsed.data.weather,
              world: parsed.data.world ?? null,
              admin_uid: uid,
            });
            if (result.applied.length === 0) {
              if (parsed.data.world && result.not_loaded.length > 0) {
                respond({
                  ok: false,
                  reason: `World '${parsed.data.world}' is not loaded; weather only applies to running worlds.`,
                });
              } else if (result.unsupported.length > 0) {
                respond({
                  ok: false,
                  reason: `${result.unsupported.join(", ")} cannot have ${parsed.data.weather} weather (its atmosphere does not allow it).`,
                });
              } else {
                respond({
                  ok: false,
                  reason: "There are no loaded worlds to set the weather in.",
                });
              }
              return;
            }
            respond({
              ok: true,
              weather: parsed.data.weather,
              worlds: [...result.applied],
              unsupported_worlds: [...result.unsupported],
            });
          })
          .catch((e: unknown): void => {
            error(
              `Error handling setWeather: ${e instanceof Error ? e.message : String(e)}`,
            );
            respond({ ok: false, reason: "Failed to set the weather." });
          });
      },
    );

    // Admin command: switch a world's mob spawning setting (or every
    // world's when none is named). Persisted like setTime and pushed into
    // running workers, where 'peaceful' also clears the world's mobs.
    // Absorbs the same wire quirks as setTime (ack in the world's place,
    // null for an explicit undefined).
    socket.on(
      "setMobSpawning",
      (
        mob_spawning: string,
        world?: WorldId | null | ((response: SetMobSpawningResponse) => void),
        maybeAck?: (response: SetMobSpawningResponse) => void,
      ): void => {
        const ack: ((response: SetMobSpawningResponse) => void) | undefined =
          typeof world === "function" ? world : maybeAck;
        const world_id: WorldId | undefined =
          world === undefined || world === null || typeof world === "function"
            ? undefined
            : world;
        const respond = (response: SetMobSpawningResponse): void => {
          if (typeof ack === "function") {
            ack(response);
          }
        };

        const uid: string | undefined = socket.data.uid;
        if (!uid) {
          error(`Ignoring setMobSpawning from socket '${socket.id}': no authenticated uid.`);
          respond({ ok: false, reason: "Not authenticated." });
          return;
        }

        const parsed = setMobSpawningRequestSchema.safeParse({
          mob_spawning,
          // `strict()` refuses an explicit undefined key, so only pass it when set
          ...(world_id === undefined ? {} : { world: world_id }),
        });
        if (!parsed.success) {
          error(`Received invalid setMobSpawning request from socket '${socket.id}'`);
          respond({
            ok: false,
            reason:
              typeof mob_spawning === "string" && !isValidMobSpawningSetting(mob_spawning)
                ? `Unknown mob spawning setting '${mob_spawning}': expected one of ${MOB_SPAWNING_SETTINGS.join(", ")}.`
                : "Invalid setMobSpawning request.",
          });
          return;
        }

        admins
          .isAdmin(uid)
          .then(async (isAdmin: boolean): Promise<void> => {
            if (!isAdmin) {
              log(
                `Refusing setMobSpawning from player '${uid}': they are not an admin.`,
              );
              respond({
                ok: false,
                reason: "Only admins can set mob spawning.",
              });
              return;
            }
            const result = await worldMobSpawning.setWorldMobSpawning({
              mob_spawning: parsed.data.mob_spawning,
              world: parsed.data.world ?? null,
              admin_uid: uid,
            });
            if (result.updated.length === 0) {
              respond({
                ok: false,
                reason: parsed.data.world
                  ? `Unknown world '${parsed.data.world}'.`
                  : "There are no worlds to set mob spawning in.",
              });
              return;
            }
            respond({
              ok: true,
              mob_spawning: parsed.data.mob_spawning,
              worlds: result.updated.map((updatedWorld): WorldId => updatedWorld.id),
              live_worlds: [...result.live],
            });
          })
          .catch((e: unknown): void => {
            error(
              `Error handling setMobSpawning: ${e instanceof Error ? e.message : String(e)}`,
            );
            respond({ ok: false, reason: "Failed to set mob spawning." });
          });
      },
    );

    // Admin command: switch what a killed player's inventory does in a world
    // (or every world when none is named). Persisted like setMobSpawning
    // and pushed into running workers, where it decides the next death.
    // Absorbs the same wire quirks (ack in the world's place, null for an
    // explicit undefined).
    socket.on(
      "setInventoryOnDeath",
      (
        inventory_on_death: string,
        world?: WorldId | null | ((response: SetInventoryOnDeathResponse) => void),
        maybeAck?: (response: SetInventoryOnDeathResponse) => void,
      ): void => {
        const ack: ((response: SetInventoryOnDeathResponse) => void) | undefined =
          typeof world === "function" ? world : maybeAck;
        const world_id: WorldId | undefined =
          world === undefined || world === null || typeof world === "function"
            ? undefined
            : world;
        const respond = (response: SetInventoryOnDeathResponse): void => {
          if (typeof ack === "function") {
            ack(response);
          }
        };

        const uid: string | undefined = socket.data.uid;
        if (!uid) {
          error(`Ignoring setInventoryOnDeath from socket '${socket.id}': no authenticated uid.`);
          respond({ ok: false, reason: "Not authenticated." });
          return;
        }

        const parsed = setInventoryOnDeathRequestSchema.safeParse({
          inventory_on_death,
          // `strict()` refuses an explicit undefined key, so only pass it when set
          ...(world_id === undefined ? {} : { world: world_id }),
        });
        if (!parsed.success) {
          error(`Received invalid setInventoryOnDeath request from socket '${socket.id}'`);
          respond({
            ok: false,
            reason:
              typeof inventory_on_death === "string" &&
              !isValidInventoryOnDeathSetting(inventory_on_death)
                ? `Unknown inventory-on-death rule '${inventory_on_death}': expected one of ${INVENTORY_ON_DEATH_SETTINGS.join(", ")}.`
                : "Invalid setInventoryOnDeath request.",
          });
          return;
        }

        admins
          .isAdmin(uid)
          .then(async (isAdmin: boolean): Promise<void> => {
            if (!isAdmin) {
              log(
                `Refusing setInventoryOnDeath from player '${uid}': they are not an admin.`,
              );
              respond({
                ok: false,
                reason: "Only admins can set what happens to inventories on death.",
              });
              return;
            }
            const result = await worldInventoryOnDeath.setWorldInventoryOnDeath({
              inventory_on_death: parsed.data.inventory_on_death,
              world: parsed.data.world ?? null,
              admin_uid: uid,
            });
            if (result.updated.length === 0) {
              respond({
                ok: false,
                reason: parsed.data.world
                  ? `Unknown world '${parsed.data.world}'.`
                  : "There are no worlds to set the rule in.",
              });
              return;
            }
            respond({
              ok: true,
              inventory_on_death: parsed.data.inventory_on_death,
              worlds: result.updated.map((updatedWorld): WorldId => updatedWorld.id),
              live_worlds: [...result.live],
            });
          })
          .catch((e: unknown): void => {
            error(
              `Error handling setInventoryOnDeath: ${e instanceof Error ? e.message : String(e)}`,
            );
            respond({ ok: false, reason: "Failed to set what happens to inventories on death." });
          });
      },
    );

    // Admin command: list every stored world with its creation time and a
    // snapshot of live state (loaded? how many players?), for the client's
    // admin worlds page. Answered entirely through the acknowledgement.
    socket.on(
      "queryWorlds",
      (ack: (response: QueryWorldsResponse) => void): void => {
        if (typeof ack !== "function") {
          error(
            `Ignoring queryWorlds from socket '${socket.id}': no acknowledgement callback.`,
          );
          return;
        }
        const uid: string | undefined = socket.data.uid;
        if (!uid) {
          error(
            `Ignoring queryWorlds from socket '${socket.id}': no authenticated uid.`,
          );
          ack({ ok: false, reason: "Not authenticated." });
          return;
        }
        admins
          .isAdmin(uid)
          .then(async (isAdmin: boolean): Promise<void> => {
            if (!isAdmin) {
              log(
                `Refusing queryWorlds from player '${uid}': they are not an admin.`,
              );
              ack({ ok: false, reason: "Only admins can list worlds." });
              return;
            }
            const stored: readonly WorldDefinition[] = await listWorlds();
            ack({
              ok: true,
              worlds: stored.map((world): WorldOverview => {
                const handle = worlds.getWorld(world.id);
                const is_loaded: boolean = handle?.isActive ?? false;
                return {
                  world,
                  is_loaded,
                  player_count: is_loaded ? handle!.playerCount : 0,
                };
              }),
            });
          })
          .catch((e: unknown): void => {
            error(
              `Error handling queryWorlds: ${e instanceof Error ? e.message : String(e)}`,
            );
            ack({ ok: false, reason: "Failed to list worlds." });
          });
      },
    );

    // Admin command: permanently delete a world (terrain and blocks cascade),
    // kicking any players in it back to the lobby first. The server's default
    // world is re-created from scratch afterwards — with the currently
    // configured default terrain generator — so joins always have a world to
    // land in. Answered entirely through the acknowledgement; a deleteWorld
    // without one is ignored rather than deleting anything silently.
    socket.on(
      "deleteWorld",
      (
        world: WorldId,
        ack: (response: DeleteWorldResponse) => void,
      ): void => {
        if (typeof ack !== "function") {
          error(
            `Ignoring deleteWorld from socket '${socket.id}': no acknowledgement callback.`,
          );
          return;
        }
        const uid: string | undefined = socket.data.uid;
        if (!uid) {
          error(
            `Ignoring deleteWorld from socket '${socket.id}': no authenticated uid.`,
          );
          ack({ ok: false, reason: "Not authenticated." });
          return;
        }
        const parsed = deleteWorldRequestSchema.safeParse({ world });
        if (!parsed.success) {
          error(
            `Received invalid deleteWorld request from socket '${socket.id}'`,
          );
          ack({
            ok: false,
            reason: "Invalid deleteWorld request: expected a world id.",
          });
          return;
        }
        const world_id: WorldId = parsed.data.world;
        admins
          .isAdmin(uid)
          .then(async (isAdmin: boolean): Promise<void> => {
            if (!isAdmin) {
              log(
                `Refusing deleteWorld from player '${uid}': they are not an admin.`,
              );
              ack({ ok: false, reason: "Only admins can delete worlds." });
              return;
            }
            const result: IWorldDeletionResult | null =
              await worldDeletion.deleteWorld({
                world: world_id,
                admin_uid: uid,
              });
            if (!result) {
              ack({ ok: false, reason: `Unknown world '${world_id}'.` });
              return;
            }
            ack({
              ok: true,
              world: result.deleted.id,
              kicked_players: result.kicked_players,
              world_regenerated: result.regenerated !== null,
            });
          })
          .catch((e: unknown): void => {
            error(
              `Error handling deleteWorld: ${e instanceof Error ? e.message : String(e)}`,
            );
            ack({ ok: false, reason: "Failed to delete the world." });
          });
      },
    );

    // Admin command: move the requesting player into another world. Only
    // initiates the swap — the server records a pending destination and sends
    // `worldSwapped`, and the client's leave-and-rejoin completes the move. A
    // world that does not exist yet is refused unless `create` is passed
    // (Socket.IO strips a trailing acknowledgement callback, so a client that
    // omits `create` lands the callback in its place — absorbed like setTime).
    socket.on(
      "swapWorld",
      (
        world: WorldId,
        create?: boolean | null | ((response: SwapWorldResponse) => void),
        maybeAck?: (response: SwapWorldResponse) => void,
      ): void => {
        const ack: ((response: SwapWorldResponse) => void) | undefined =
          typeof create === "function" ? create : maybeAck;
        const createFlag: boolean = create === true;
        const respond = (response: SwapWorldResponse): void => {
          if (typeof ack === "function") {
            ack(response);
          }
        };

        const uid: string | undefined = socket.data.uid;
        if (!uid) {
          error(
            `Ignoring swapWorld from socket '${socket.id}': no authenticated uid.`,
          );
          respond({ ok: false, reason: "Not authenticated." });
          return;
        }
        const parsed = swapWorldRequestSchema.safeParse({
          world,
          create: createFlag,
        });
        if (!parsed.success) {
          error(`Received invalid swapWorld request from socket '${socket.id}'`);
          respond({
            ok: false,
            reason: "Invalid swapWorld request: expected a world id.",
          });
          return;
        }

        admins
          .isAdmin(uid)
          .then(async (isAdmin: boolean): Promise<void> => {
            if (!isAdmin) {
              log(
                `Refusing swapWorld from player '${uid}': they are not an admin.`,
              );
              respond({ ok: false, reason: "Only admins can swap worlds." });
              return;
            }
            respond(
              await worldSwap.swapConnectedPlayer({
                socket_id: socket.id,
                uid,
                world: parsed.data.world,
                create: parsed.data.create ?? false,
              }),
            );
          })
          .catch((e: unknown): void => {
            error(
              `Error handling swapWorld: ${e instanceof Error ? e.message : String(e)}`,
            );
            respond({ ok: false, reason: "Failed to swap worlds." });
          });
      },
    );

    // Admin command: restore a player's health to full. The target — the
    // requester when omitted, otherwise a character name or uid — is
    // resolved by the controller, which runs the heal in whatever world the
    // player is in and answers with the game loop's real outcome. Two wire
    // quirks are absorbed: a client that sends only the acknowledgement
    // lands it in `request`'s place, and JSON turns an explicit undefined
    // target into a missing key (or null, if the client is sloppy).
    socket.on(
      "healPlayer",
      (
        request?: HealPlayerRequest | ((response: HealPlayerResponse) => void),
        maybeAck?: (response: HealPlayerResponse) => void,
      ): void => {
        const ack: ((response: HealPlayerResponse) => void) | undefined =
          typeof request === "function" ? request : maybeAck;
        const respond = (response: HealPlayerResponse): void => {
          if (typeof ack === "function") {
            ack(response);
          }
        };

        const uid: string | undefined = socket.data.uid;
        if (!uid) {
          error(
            `Ignoring healPlayer from socket '${socket.id}': no authenticated uid.`,
          );
          respond({ ok: false, reason: "Not authenticated." });
          return;
        }
        const parsed = healPlayerRequestSchema.safeParse(
          normalizeAdminPlayerCommandRequest(request),
        );
        if (!parsed.success) {
          error(`Received invalid healPlayer request from socket '${socket.id}'`);
          respond({
            ok: false,
            reason:
              "Invalid healPlayer request: the target must be a character name or uid.",
          });
          return;
        }

        admins
          .isAdmin(uid)
          .then(async (isAdmin: boolean): Promise<void> => {
            if (!isAdmin) {
              log(
                `Refusing healPlayer from player '${uid}': they are not an admin.`,
              );
              respond({ ok: false, reason: "Only admins can heal players." });
              return;
            }
            respond(
              await adminPlayerCommands.healPlayer({
                socket_id: socket.id,
                admin_uid: uid,
                ...(parsed.data.target === undefined
                  ? {}
                  : { target: parsed.data.target }),
              }),
            );
          })
          .catch((e: unknown): void => {
            error(
              `Error handling healPlayer: ${e instanceof Error ? e.message : String(e)}`,
            );
            respond({ ok: false, reason: "Failed to heal the player." });
          });
      },
    );

    // Admin command: put items into a player's inventory. Target resolution
    // and acknowledgement exactly like healPlayer; the response reports how
    // many items landed and how many did not fit.
    socket.on(
      "giveItem",
      (
        request?: GiveItemRequest | ((response: GiveItemResponse) => void),
        maybeAck?: (response: GiveItemResponse) => void,
      ): void => {
        const ack: ((response: GiveItemResponse) => void) | undefined =
          typeof request === "function" ? request : maybeAck;
        const respond = (response: GiveItemResponse): void => {
          if (typeof ack === "function") {
            ack(response);
          }
        };

        const uid: string | undefined = socket.data.uid;
        if (!uid) {
          error(
            `Ignoring giveItem from socket '${socket.id}': no authenticated uid.`,
          );
          respond({ ok: false, reason: "Not authenticated." });
          return;
        }
        const parsed = giveItemRequestSchema.safeParse(
          normalizeAdminPlayerCommandRequest(request),
        );
        if (!parsed.success) {
          error(`Received invalid giveItem request from socket '${socket.id}'`);
          respond({
            ok: false,
            reason:
              "Invalid giveItem request: expected a known item type, an optional positive quantity, and an optional character name or uid.",
          });
          return;
        }

        admins
          .isAdmin(uid)
          .then(async (isAdmin: boolean): Promise<void> => {
            if (!isAdmin) {
              log(
                `Refusing giveItem from player '${uid}': they are not an admin.`,
              );
              respond({ ok: false, reason: "Only admins can give items." });
              return;
            }
            respond(
              await adminPlayerCommands.giveItem({
                socket_id: socket.id,
                admin_uid: uid,
                item_type_id: parsed.data.item_type_id,
                quantity: parsed.data.quantity ?? 1,
                ...(parsed.data.target === undefined
                  ? {}
                  : { target: parsed.data.target }),
              }),
            );
          })
          .catch((e: unknown): void => {
            error(
              `Error handling giveItem: ${e instanceof Error ? e.message : String(e)}`,
            );
            respond({ ok: false, reason: "Failed to give the item." });
          });
      },
    );

    socket.on("playerLeave", (): void => {
      log(`Socket '${socket.id}' requested to leave the game.`);
      worlds.leave(socket);
    });

    socket.on("disconnect", (): void => {
      log(`Game socket disconnected: '${socket.id}'`);
      worlds.leave(socket);
    });
  });
}
