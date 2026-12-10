// GameServerTransport.ts
//
// The part of a Socket.IO server the game server is written against: sockets
// that connect, listen for the wire protocol's client events and are sent
// its server events, alone or by room. The dedicated server hands in its
// real Socket.IO server (which has this shape); a game played offline hands
// in the in-memory one of `local/` — the game server cannot tell them apart.

import type {
  ClientToServerEvents,
  ServerToClientEvents,
} from "@lorahworld/common/SocketEvents";

/** Something server events can be sent to: one socket, a room, or everyone. */
export interface IGameServerEmitter {
  emit<E extends keyof ServerToClientEvents>(
    event: E,
    ...args: Parameters<ServerToClientEvents[E]>
  ): boolean;
}

/** What whoever authenticated the socket bound to it. */
export interface IGameServerSocketData {
  uid?: string;
}

/** One connected client. */
export interface IGameServerSocket extends IGameServerEmitter {
  readonly id: string;
  data: IGameServerSocketData;
  on<E extends keyof ClientToServerEvents>(
    event: E,
    listener: ClientToServerEvents[E],
  ): unknown;
  on(event: "disconnect", listener: (reason: string) => void): unknown;
  join(room: string): Promise<void> | void;
  leave(room: string): Promise<void> | void;
}

/** The server every client is connected to. `emit` reaches all of them. */
export interface IGameServer extends IGameServerEmitter {
  on(event: "connection", listener: (socket: IGameServerSocket) => void): unknown;
  /**
   * Everyone in a room — or in any of several rooms, each socket once (as
   * Socket.IO's own `to` takes them: the payload is encoded once for all).
   */
  to(room: string | string[]): IGameServerEmitter;
  /** The connected sockets by id (only the root namespace exists). */
  of(namespace: "/"): { readonly sockets: ReadonlyMap<string, IGameServerSocket> };
}
