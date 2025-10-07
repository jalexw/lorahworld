import { PlayerAppearanceDefinition } from "@lorahworld/common/player";
import type { ClientToServerEvents, ServerToClientEvents } from "@lorahworld/common/SocketEvents"
import { Server as SocketIOServer } from "socket.io";

interface InterServerEvents {}

interface SocketData {
  username: string;
  appearance: PlayerAppearanceDefinition;
}

export type Server = SocketIOServer<ClientToServerEvents, ServerToClientEvents, InterServerEvents, SocketData>

export default function createServer(): Server {
  const io = new SocketIOServer<ClientToServerEvents, ServerToClientEvents>({

  })
  return io;
}
