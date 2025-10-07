import type { Socket as TSocket } from "socket.io-client";
import type {
  ClientToServerEvents,
  ServerToClientEvents,
} from "@lorahworld/common/SocketEvents";
export type Socket = TSocket<ServerToClientEvents, ClientToServerEvents>;