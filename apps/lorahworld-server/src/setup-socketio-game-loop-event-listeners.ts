import { log, warn, error, verbose } from "@/utils/logger";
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
import type { ISetupGameLoopEventListeners } from "./game-loop";
import type LorahworldServer from "./lorahworld-server";
import type SocketUserMap from "./SocketUserMap";

const joinGameRequestSchema = createJoinGameRequestSchema(z);
const queryTerrainRequestSchema = createQueryTerrainRequestSchema(z);

type TListenerSetupFn = (listeners: ISetupGameLoopEventListeners) => void;
type TListenerSetupFnFactory = (
  server: LorahworldServer,
  socketUserMap: SocketUserMap,
) => TListenerSetupFn;

function withSocketIoServer(
  server: LorahworldServer,
  socketUserMap: SocketUserMap,
): TListenerSetupFn {
  return function setupSocketIOGameLoopEventListeners({
    addToJoinQueue,
    setLastPlayerInputs,
    kickPlayer,
    queryTerrain,
  }: ISetupGameLoopEventListeners): void {
    verbose("Setting up server event listeners...");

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
        const username: string = parsed.data.username;
        log(
          `Player '${username}' is attempting to join the game! (socket ID: ${socket.id})`,
        );

        try {
          addToJoinQueue(parsed.data);
        } catch (e: unknown) {
          let errorMsg: string = "";
          if (e instanceof Error) {
            errorMsg = e.message;
          }

          error(`Error handling playerJoin: ${errorMsg}`);
          return;
        }
        socketUserMap.setAssociatedUser(socket.id, username);
      });

      socket.on("playerMove", (input: ClientControlsInput) => {
        try {
          setLastPlayerInputs(input);
        } catch (error) {
          console.error("Error handling playerMove:", error);
        }
      });

      socket.on("queryTerrain", (query: QueryTerrainRequest): void => {
        const parsed = queryTerrainRequestSchema.safeParse(query);
        if (!parsed.success) {
          error(
            `Received invalid terrain query from socket '${socket.id}'`,
          );
          return;
        }
        try {
          queryTerrain(parsed.data);
        } catch (e: unknown) {
          error(
            `Error handling queryTerrain: ${e instanceof Error ? e.message : String(e)}`,
          );
        }
      });

      socket.on("playerLeave", (): void => {
        let username: string;
        try {
          username = socketUserMap.getAssociatedUser(socket.id);
        } catch (e: unknown) {
          warn(
            `Received playerLeave from socket '${socket.id}' with no associated player.`,
          );
          return;
        }
        log(`Player '${username}' is leaving the game.`);
        kickPlayer(username);
      });

      socket.on("disconnect", (): void => {
        log(`Game socket disconnected: '${socket.id}'`);
        let username: string;
        try {
          username = socketUserMap.getAssociatedUser(socket.id);
        } catch (e: unknown) {
          error(
            `Failed to load username associated with socket ID '${socket.id}'!`,
          );
          return;
        }
        kickPlayer(username);
        return;
      });

      // socket.on("error", (error) => {
      //   console.error("Socket error:", error);
      // });
    });
  };
}

export default withSocketIoServer satisfies TListenerSetupFnFactory;
