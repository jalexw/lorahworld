// local-socket-protocol.ts
//
// What travels between a player's page and the local game server running in
// its Web Worker: the same wire events a Socket.IO connection carries
// (`@lorahworld/common/SocketEvents`), wrapped in packets small enough to
// need no library — an event with its arguments, the acknowledgement of
// one, and the connection opening and closing. Packets cross by
// `postMessage`, so their contents are structured-cloned: typed arrays
// (packed terrain) arrive as typed arrays.

/** How a client introduces itself (the place of Socket.IO's handshake `auth`). */
export interface ILocalSocketHandshake {
  /** The player's uid: it is their own server, so nothing checks it. */
  uid: string;
}

export type TLocalClientPacket =
  | { type: "connect"; handshake: ILocalSocketHandshake }
  | {
      type: "event";
      event: string;
      args: unknown[];
      /** Set when the client passed an acknowledgement callback. */
      ack_id?: number;
    }
  | { type: "disconnect" };

export type TLocalServerPacket =
  | { type: "connected"; socket_id: string }
  | { type: "event"; event: string; args: unknown[] }
  | { type: "ack"; ack_id: number; args: unknown[] }
  | { type: "disconnected"; reason: string };

/** Sends packets one way across the page ↔ worker boundary. */
export type TLocalPacketSender<TPacket> = (packet: TPacket) => void;
