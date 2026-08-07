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
  createCastFireballRequestSchema,
  type CreateCharacterRequest,
  type DeleteCharacterRequest,
  type SendChatMessageRequest,
  type UpdateCharacterAppearanceRequest,
  type MeleeAttackRequest,
  type CastFireballRequest,
} from "@lorahworld/common/SocketEvents";
import { DefaultCharacterAppearance, type Character } from "@lorahworld/common/player";
import {
  createQueryTerrainRequestSchema,
  type QueryTerrainRequest,
} from "@lorahworld/common/Terrain";
import type { LorahworldServerConfig } from "@lorahworld/common/LorahworldServerConfig";
import type { AnnounceServerPlayerListEvent } from "@lorahworld/common/SocketEvents";
import { z } from "zod";
import type LorahworldServer from "./lorahworld-server";
import type { WorldManager } from "./world/WorldManager";
import type { ICharacterStore } from "./characters/ICharacterStore";
import { CharacterNameTakenError } from "@/db/queries/characters/createCharacter";

const joinGameRequestSchema = createJoinGameRequestSchema(z);
const createCharacterRequestSchema = createCreateCharacterRequestSchema(z);
const updateCharacterAppearanceRequestSchema =
  createUpdateCharacterAppearanceRequestSchema(z);
const deleteCharacterRequestSchema = createDeleteCharacterRequestSchema(z);
const queryTerrainRequestSchema = createQueryTerrainRequestSchema(z);
const sendChatMessageRequestSchema = createSendChatMessageRequestSchema(z);
const meleeAttackRequestSchema = createMeleeAttackRequestSchema(z);
const castFireballRequestSchema = createCastFireballRequestSchema(z);

/**
 * One entry per authenticated user currently connected to the server; a
 * socket that joined a world contributes its character, a socket still in the
 * lobby contributes a bare uid.
 */
function buildServerPlayerList(
  server: LorahworldServer,
  worlds: WorldManager,
): AnnounceServerPlayerListEvent {
  type PlayerEntry = AnnounceServerPlayerListEvent["players"][number];
  const players = new Map<string, PlayerEntry>();
  for (const connected of server.of("/").sockets.values()) {
    const uid: string | undefined = connected.data.uid;
    if (!uid) {
      continue;
    }
    const character = worlds.getSocketCharacter(connected.id);
    if (character) {
      players.set(uid, {
        uid,
        character_id: character.character_id,
        character_name: character.character_name,
        character_appearance: character.character_appearance,
      });
    } else if (!players.has(uid)) {
      players.set(uid, { uid });
    }
  }
  return {
    type: "serverPlayerList",
    server_timestamp: Date.now(),
    players: [...players.values()],
  };
}

export default function setupConnectionHandlers(
  server: LorahworldServer,
  worlds: WorldManager,
  characters: ICharacterStore,
  // Public (wire-safe) config, already stripped of server-only flags — see
  // toPublicServerConfig in utils/config.ts.
  config: LorahworldServerConfig,
): void {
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
      socket.emit("serverPlayerList", buildServerPlayerList(server, worlds));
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

    socket.on("castFireball", (request: CastFireballRequest): void => {
      const parsed = castFireballRequestSchema.safeParse(request);
      if (!parsed.success) {
        error(`Received invalid castFireball request from socket '${socket.id}'`);
        return;
      }
      try {
        // WorldManager stamps the uid from the socket's world association
        worlds.castFireball(socket.id, parsed.data);
      } catch (e: unknown) {
        error(
          `Error handling castFireball: ${e instanceof Error ? e.message : String(e)}`,
        );
      }
    });

    socket.on("queryTerrain", (query: QueryTerrainRequest): void => {
      const parsed = queryTerrainRequestSchema.safeParse(query);
      if (!parsed.success) {
        error(`Received invalid terrain query from socket '${socket.id}'`);
        return;
      }
      try {
        worlds.queryTerrain(socket.id, parsed.data);
      } catch (e: unknown) {
        error(
          `Error handling queryTerrain: ${e instanceof Error ? e.message : String(e)}`,
        );
      }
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
