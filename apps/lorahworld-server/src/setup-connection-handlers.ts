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
import { z } from "zod";
import type LorahworldServer from "./lorahworld-server";
import type { WorldManager } from "./world/WorldManager";

const joinGameRequestSchema = createJoinGameRequestSchema(z);
const queryTerrainRequestSchema = createQueryTerrainRequestSchema(z);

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
      worlds.join(socket, parsed.data).catch((e: unknown) => {
        error(
          `Error handling playerJoin: ${e instanceof Error ? e.message : String(e)}`,
        );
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
