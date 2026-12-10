// LocalSocketServer.ts
//
// The game server's transport (transport/GameServerTransport.ts) without a
// network: an in-memory stand-in for the Socket.IO server, with sockets,
// rooms and acknowledgements, fed by the packets of local-socket-protocol.ts
// instead of a WebSocket. The local game server (create-local-game-server.ts)
// hands it to the same `createGameServer` the dedicated server hands
// Socket.IO to.

import type {
  ClientToServerEvents,
  ServerToClientEvents,
} from "@lorahworld/common/SocketEvents";
import type {
  IGameServer,
  IGameServerEmitter,
  IGameServerSocket,
  IGameServerSocketData,
} from "@/transport/GameServerTransport";
import type {
  ILocalSocketHandshake,
  TLocalClientPacket,
  TLocalPacketSender,
  TLocalServerPacket,
} from "./local-socket-protocol";

type TListener = (...args: unknown[]) => unknown;

/** One connected client: listeners for what it sends, packets for what it is sent. */
class LocalServerSocket implements IGameServerSocket {
  public readonly id: string;
  public readonly data: IGameServerSocketData;
  public readonly rooms: Set<string> = new Set();
  private readonly listeners: Map<string, TListener[]> = new Map();
  private readonly send: TLocalPacketSender<TLocalServerPacket>;

  public constructor(
    id: string,
    handshake: ILocalSocketHandshake,
    send: TLocalPacketSender<TLocalServerPacket>,
  ) {
    this.id = id;
    this.data = { uid: handshake.uid };
    this.send = send;
  }

  public on<E extends keyof ClientToServerEvents>(
    event: E,
    listener: ClientToServerEvents[E],
  ): this;
  public on(event: "disconnect", listener: (reason: string) => void): this;
  public on(event: string, listener: unknown): this {
    const listeners: TListener[] = this.listeners.get(event) ?? [];
    listeners.push(listener as TListener);
    this.listeners.set(event, listeners);
    return this;
  }

  public emit<E extends keyof ServerToClientEvents>(
    event: E,
    ...args: Parameters<ServerToClientEvents[E]>
  ): boolean {
    this.send({ type: "event", event, args });
    return true;
  }

  public join(room: string): void {
    this.rooms.add(room);
  }

  public leave(room: string): void {
    this.rooms.delete(room);
  }

  /** Call the listeners of something the client sent (or of its disconnect). */
  public dispatch(event: string, args: unknown[]): void {
    for (const listener of this.listeners.get(event) ?? []) {
      listener(...args);
    }
  }

  /** Answer an event the client sent with an acknowledgement callback. */
  public acknowledge(ack_id: number, args: unknown[]): void {
    this.send({ type: "ack", ack_id, args });
  }
}

/** The client's end of a connection, as the server sees it. */
export interface ILocalServerConnection {
  readonly socket_id: string;
  /** Hand the server a packet the client sent. */
  receive(packet: TLocalClientPacket): void;
}

export class LocalSocketServer implements IGameServer {
  private readonly socketsById: Map<string, LocalServerSocket> = new Map();
  private readonly connectionListeners: ((socket: IGameServerSocket) => void)[] = [];
  private nextSocketNumber: number = 1;

  public on(event: "connection", listener: (socket: IGameServerSocket) => void): this {
    if (event === "connection") {
      this.connectionListeners.push(listener);
    }
    return this;
  }

  public emit<E extends keyof ServerToClientEvents>(
    event: E,
    ...args: Parameters<ServerToClientEvents[E]>
  ): boolean {
    for (const socket of this.socketsById.values()) {
      socket.emit(event, ...args);
    }
    return true;
  }

  public to(room: string | string[]): IGameServerEmitter {
    const rooms: readonly string[] = typeof room === "string" ? [room] : room;
    return {
      emit: <E extends keyof ServerToClientEvents>(
        event: E,
        ...args: Parameters<ServerToClientEvents[E]>
      ): boolean => {
        // Each socket once, however many of the rooms it is in
        for (const socket of this.socketsById.values()) {
          if (rooms.some((name: string): boolean => socket.rooms.has(name))) {
            socket.emit(event, ...args);
          }
        }
        return true;
      },
    };
  }

  public of(_namespace: "/"): { readonly sockets: ReadonlyMap<string, IGameServerSocket> } {
    return { sockets: this.socketsById };
  }

  /**
   * Open a connection: the socket is announced to the game server (which
   * attaches its event handlers) and the client told it is connected.
   * `send` carries the server's packets back to that client.
   */
  public connect(
    handshake: ILocalSocketHandshake,
    send: TLocalPacketSender<TLocalServerPacket>,
  ): ILocalServerConnection {
    const socket_id: string = `local-${this.nextSocketNumber++}`;
    const socket = new LocalServerSocket(socket_id, handshake, send);
    this.socketsById.set(socket_id, socket);
    for (const listener of this.connectionListeners) {
      listener(socket);
    }
    send({ type: "connected", socket_id });

    return {
      socket_id,
      receive: (packet: TLocalClientPacket): void => {
        if (!this.socketsById.has(socket_id)) {
          return;
        }
        switch (packet.type) {
          case "event": {
            const { ack_id } = packet;
            // The acknowledgement callback rides last, as Socket.IO passes it
            const args: unknown[] =
              ack_id === undefined
                ? packet.args
                : [
                    ...packet.args,
                    (...ackArgs: unknown[]): void => socket.acknowledge(ack_id, ackArgs),
                  ];
            socket.dispatch(packet.event, args);
            return;
          }
          case "disconnect":
            this.socketsById.delete(socket_id);
            socket.dispatch("disconnect", ["client namespace disconnect"]);
            send({ type: "disconnected", reason: "io client disconnect" });
            return;
          case "connect":
            // Already connected: one connection, one handshake
            return;
        }
      },
    };
  }
}

export default LocalSocketServer;
