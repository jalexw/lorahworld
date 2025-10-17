import { log, warn, error, verbose } from "@/utils/logger";
import type { ClientControlsInput } from "@lorahworld/common/ClientControlsInput";
import {
  createJoinGameRequestSchema,
  type JoinGameRequest,
} from "@lorahworld/common/JoinGameRequest";
import { z } from "zod";
import type { ISetupGameLoopEventListeners } from "./game-loop";
import type LorahworldServer from "./lorahworld-server";

const joinGameRequestSchema = createJoinGameRequestSchema(z);

type TListenerSetupFn = (listeners: ISetupGameLoopEventListeners) => void;
type TListenerSetupFnFactory = (server: LorahworldServer) => TListenerSetupFn;

function withSocketIoServer(server: LorahworldServer): TListenerSetupFn {
  return function setupSocketIOGameLoopEventListeners({
    addToJoinQueue,
    setLastPlayerInputs,
  }: ISetupGameLoopEventListeners): void {
    verbose("Setting up server event listeners...");

    server.on("connection", (socket) => {
      log(`Game socket connected: ${socket.id}`);

      socket.on("playerJoin", (joinReq: JoinGameRequest) => {
        const parsed = joinGameRequestSchema.safeParse(joinReq);
        if (!parsed.success) {
          error(
            `Received invalid request to join game from socket '${socket.id}'`,
          );
          return;
        }
        const username: string = parsed.data.username;
        verbose(`Player '${username}' is attempting to join the game`);

        try {
          addToJoinQueue(parsed.data);
        } catch (e: unknown) {
          let errorMsg: string = "";
          if (e instanceof Error) {
            errorMsg = e.message;
          }

          error(`Error handling playerJoin: ${errorMsg}`);
        }
      });

      socket.on("playerMove", (input: ClientControlsInput) => {
        try {
          setLastPlayerInputs(input);
        } catch (error) {
          console.error("Error handling playerMove:", error);
        }
      });

      // socket.on("disconnect", () => {
      //   log(`Player disconnected: ${socket.id}`);
      //   removePlayer(server, socket.id);
      // });

      // socket.on("error", (error) => {
      //   console.error("Socket error:", error);
      // });
    });
  };
}

export default withSocketIoServer satisfies TListenerSetupFnFactory;
