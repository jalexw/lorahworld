import type LorahworldServer from "@/lorahworld-server";
import { log, warn, error, verbose } from '@/utils/logger';
import { ClientControlsInput } from "@lorahworld/common/ClientControlsInput";
import { createJoinGameRequestSchema, type JoinGameRequest } from "@lorahworld/common/JoinGameRequest";
import { z } from "zod";

export interface ISetupGameLoopEventListeners {
  server: LorahworldServer;
  addToJoinQueue: (joinGameRequest: JoinGameRequest) => void;
  setLastPlayerInputs: (inputs: ClientControlsInput) => void;
}

const joinGameRequestSchema = createJoinGameRequestSchema(z);

export default function setupGameLoopEventListeners({ server, addToJoinQueue, setLastPlayerInputs }: ISetupGameLoopEventListeners): void {
  verbose("Setting up server event listeners...");
  
  server.on("connection", (socket) => {
    log(`Player connected: ${socket.id}`);

    socket.on('playerJoin', (joinReq: JoinGameRequest) => {
      const parsed = joinGameRequestSchema.safeParse(joinReq);
      if (!parsed.success) {
        error(`Received invalid request to join game from socket '${socket.id}'`)
        return;
      }
      const username: string = parsed.data.username;
      verbose(`Player '${username}' is attempting to join the game`);

      try {
        addToJoinQueue(parsed.data);
        // spawnPlayer(socket, username, appearance);
        // log(`Player '${username}' joined the game`);
      } catch (e: unknown) {
        let errorMsg: string = ""
        if (e instanceof Error) {
          errorMsg = e.message;
        }

        error(`Error handling playerJoin: ${errorMsg}`);
      }
    })


    socket.on("playerMove", (input: ClientControlsInput) => {
      if (input.socket_id !== socket.id) {
        throw new Error("Mismatch in socket ID! Attempting to supply input for different user?")
      }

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
}