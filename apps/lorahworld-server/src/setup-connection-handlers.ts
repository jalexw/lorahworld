// setup-connection-handlers.ts
//
// Wires Socket.IO connections to the WorldManager. Each socket's events are
// validated and then routed to the worker for the world it belongs to. (This
// replaces the old single in-process game loop wiring.)

import { log, error, verbose } from "@/utils/logger";
import type { ClientControlsInput } from "@lorahworld/common/ClientControlsInput";
import {
  createJoinGameRequestSchema,
  type JoinGameRequest,
} from "@lorahworld/common/JoinGameRequest";
import {
  createQueryTerrainRequestSchema,
  type QueryTerrainRequest,
} from "@lorahworld/common/Terrain";
import type { LorahworldServerConfig } from "@lorahworld/common/LorahworldServerConfig";
import type {
  AnnouncePlayerJoinedServerEvent,
  AnnounceServerPlayerListEvent,
} from "@lorahworld/common/SocketEvents";
import { z } from "zod";
import type LorahworldServer from "./lorahworld-server";
import type { LorahworldServerRuntimeConfig } from "@/utils/config";
import type { WorldManager } from "./world/WorldManager";

const joinGameRequestSchema = createJoinGameRequestSchema(z);
const queryTerrainRequestSchema = createQueryTerrainRequestSchema(z);

/**
 * The server's runtime config is the shared wire schema plus server-private
 * flags (see {@link LorahworldServerRuntimeConfig}); rebuild the wire shape
 * explicitly so those flags can never ride along in a `serverConfig`
 * announcement (the shared schema is strict, so an extra key would also fail
 * client-side validation).
 */
function toWireConfig(
  config: LorahworldServerConfig | LorahworldServerRuntimeConfig,
): LorahworldServerConfig {
  const {
    dangerously_allow_insecure_uid_auth: _dangerously_allow_insecure_uid_auth,
    ...wire_config
  } = config as LorahworldServerRuntimeConfig;
  return wire_config;
}

/**
 * Snapshot the players currently connected to this server (deduplicated by
 * uid — two sockets sharing a uid are the same player). Usernames are only
 * known for sockets that have joined a world (playerJoin carries them).
 */
function listConnectedPlayers(
  server: LorahworldServer,
): AnnounceServerPlayerListEvent["players"] {
  const playersByUid = new Map<string, { uid: string; username?: string }>();
  for (const socket of server.sockets.sockets.values()) {
    const uid: unknown = socket.data.uid;
    if (typeof uid !== "string") {
      continue;
    }
    const username: unknown = socket.data.username;
    const existing = playersByUid.get(uid);
    if (existing && typeof existing.username === "string") {
      continue;
    }
    playersByUid.set(uid, {
      uid,
      ...(typeof username === "string" && username.length > 0
        ? { username }
        : {}),
    });
  }
  return Array.from(playersByUid.values());
}

export default function setupConnectionHandlers(
  server: LorahworldServer,
  worlds: WorldManager,
): void {
  verbose("Setting up server connection handlers...");

  server.on("connection", (socket) => {
    log(`Game socket connected: '${socket.id}'`);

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
        `Player '${uid}' is attempting to join the game! (socket ID: ${socket.id})`,
      );
      worlds
        .join(socket, parsed.data)
        .then((): void => {
          // Remember the identity the player joined with so the server player
          // list can report it, then announce the join server-wide: clients
          // key their username/appearance registries off this event, and the
          // joining client's own loading gate waits for it.
          socket.data.username = parsed.data.username;
          if (parsed.data.appearance) {
            socket.data.appearance = parsed.data.appearance;
          }
          const announcement: AnnouncePlayerJoinedServerEvent = {
            type: "playerJoinedServer",
            uid,
            username: parsed.data.username,
            ...(parsed.data.appearance
              ? { appearance: parsed.data.appearance }
              : {}),
          };
          server.emit("playerJoinedServer", announcement);
        })
        .catch((e: unknown) => {
          error(
            `Error handling playerJoin: ${e instanceof Error ? e.message : String(e)}`,
          );
        });
    });

    socket.on("queryServerConfig", (): void => {
      socket.emit("serverConfig", {
        type: "serverConfig",
        server_timestamp: Date.now(),
        config: toWireConfig(server.config),
      });
    });

    socket.on("queryServerPlayerList", (): void => {
      socket.emit("serverPlayerList", {
        type: "serverPlayerList",
        server_timestamp: Date.now(),
        players: listConnectedPlayers(server),
      });
    });

    socket.on("playerMove", (input: ClientControlsInput) => {
      try {
        worlds.move(socket.id, input);
      } catch (e: unknown) {
        console.error("Error handling playerMove:", e);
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
