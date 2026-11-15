// LocalClientSocket.ts
//
// The player's end of a connection to the local game server: the part of a
// socket.io-client `Socket` the game client uses — `on` / `off` / `emit`
// with acknowledgements, `timeout(ms).emit`, `connect` / `disconnect`,
// `connected`, `id` — speaking the packets of local-socket-protocol.ts to
// the Web Worker the server runs in (local-game-server-worker.ts) instead
// of a WebSocket. The client's GameServerConnection is handed one of these
// where it would open a Socket.IO connection, and nothing above it changes.

import type {
  ClientToServerEvents,
  ServerToClientEvents,
} from "@lorahworld/common/SocketEvents";
import type { ICreateLocalGameServerOpts } from "./create-local-game-server";
import type {
  TLocalGameServerWorkerRequest,
  TLocalGameServerWorkerResponse,
} from "./local-game-server-worker";
import type { ILocalSocketHandshake, TLocalServerPacket } from "./local-socket-protocol";

type TListener = (...args: unknown[]) => void;

/** The events a socket raises about itself, as socket.io-client names them. */
interface ILocalSocketReservedEvents {
  connect: () => void;
  disconnect: (reason: string) => void;
  connect_error: (error: Error) => void;
}

type TLocalClientListenEvents = ServerToClientEvents & ILocalSocketReservedEvents;

/** The Web Worker the server runs in, as far as the socket needs it. */
export interface ILocalGameServerWorker {
  postMessage(message: TLocalGameServerWorkerRequest): void;
  addEventListener(type: "message", listener: (event: { data: unknown }) => void): void;
  addEventListener(type: "error", listener: (event: { message?: string }) => void): void;
  terminate(): void;
}

export interface ILocalClientSocketOpts {
  /** A freshly created worker whose module calls `serveLocalGameServer`. */
  worker: ILocalGameServerWorker;
  /** The session's server: booted in the worker when the socket is created. */
  server: ICreateLocalGameServerOpts;
  handshake: ILocalSocketHandshake;
}

/** An `emit` whose acknowledgement gives up after a while (`socket.timeout(ms)`). */
export interface ILocalTimeoutEmitter {
  emit<E extends keyof ClientToServerEvents>(event: E, ...args: unknown[]): void;
}

export class LocalClientSocket {
  private readonly worker: ILocalGameServerWorker;
  private readonly handshake: ILocalSocketHandshake;
  private readonly listeners: Map<string, TListener[]> = new Map();
  private readonly pendingAcks: Map<number, TListener> = new Map();
  private nextAckId: number = 1;
  private socketId: string | undefined = undefined;
  private isConnected: boolean = false;
  private isConnecting: boolean = false;
  private terminated: boolean = false;

  public constructor(opts: ILocalClientSocketOpts) {
    this.worker = opts.worker;
    this.handshake = opts.handshake;
    this.worker.addEventListener("message", (event: { data: unknown }): void => {
      this.onWorkerMessage(event.data as TLocalGameServerWorkerResponse);
    });
    this.worker.addEventListener("error", (event: { message?: string }): void => {
      this.fail(event.message ?? "The local game server crashed.");
    });
    this.worker.postMessage({ type: "boot", options: opts.server });
  }

  /** The server's id for this connection, while there is one. */
  public get id(): string | undefined {
    return this.socketId;
  }

  public get connected(): boolean {
    return this.isConnected;
  }

  public on<E extends keyof TLocalClientListenEvents>(
    event: E,
    listener: TLocalClientListenEvents[E],
  ): this {
    const listeners: TListener[] = this.listeners.get(event) ?? [];
    listeners.push(listener as TListener);
    this.listeners.set(event, listeners);
    return this;
  }

  /** Remove one listener of an event, or all of them when none is named. */
  public off<E extends keyof TLocalClientListenEvents>(
    event: E,
    listener?: TLocalClientListenEvents[E],
  ): this {
    if (!listener) {
      this.listeners.delete(event);
      return this;
    }
    const listeners: TListener[] | undefined = this.listeners.get(event);
    if (listeners) {
      this.listeners.set(
        event,
        listeners.filter((existing): boolean => existing !== listener),
      );
    }
    return this;
  }

  /** Send an event; a function as the last argument is its acknowledgement callback. */
  public emit<E extends keyof ClientToServerEvents>(
    event: E,
    ...args: Parameters<ClientToServerEvents[E]>
  ): this {
    this.send(event, args as unknown[]);
    return this;
  }

  /**
   * As socket.io-client: the acknowledgement callback of an event emitted
   * through the result takes an error first — set when the server has not
   * answered within `timeoutMs`.
   */
  public timeout(timeoutMs: number): ILocalTimeoutEmitter {
    return {
      emit: (event: string, ...args: unknown[]): void => {
        const callback: unknown = args[args.length - 1];
        if (typeof callback !== "function") {
          this.send(event, args);
          return;
        }
        let settled: boolean = false;
        const timer = setTimeout((): void => {
          if (settled) {
            return;
          }
          settled = true;
          (callback as TListener)(new Error("operation has timed out"));
        }, timeoutMs);
        this.send(event, [
          ...args.slice(0, -1),
          (...ackArgs: unknown[]): void => {
            if (settled) {
              return;
            }
            settled = true;
            clearTimeout(timer);
            (callback as TListener)(null, ...ackArgs);
          },
        ]);
      },
    };
  }

  public connect(): this {
    if (this.isConnected || this.isConnecting || this.terminated) {
      return this;
    }
    this.isConnecting = true;
    // Queued by the worker until its server is ready
    this.worker.postMessage({
      type: "packet",
      packet: { type: "connect", handshake: this.handshake },
    });
    return this;
  }

  /** Leave the server (as a closed socket does), keeping it running for a reconnect. */
  public disconnect(): this {
    if (!this.isConnected && !this.isConnecting) {
      return this;
    }
    this.worker.postMessage({ type: "packet", packet: { type: "disconnect" } });
    this.onDisconnected("io client disconnect");
    return this;
  }

  /** Disconnect and end the server's worker, and with it everything the server held. */
  public terminate(): void {
    if (this.terminated) {
      return;
    }
    this.disconnect();
    this.terminated = true;
    this.worker.terminate();
  }

  /**
   * Calls an incoming event's listeners. A method by socket.io-client's own
   * name for it, so the client's socket event profiler can wrap it on
   * either kind of socket.
   */
  public emitEvent(args: unknown[]): void {
    const [event, ...eventArgs] = args;
    if (typeof event !== "string") {
      return;
    }
    this.dispatch(event, eventArgs);
  }

  private dispatch(event: string, args: unknown[]): void {
    // Copied: a listener may remove itself while the event is dispatched
    for (const listener of [...(this.listeners.get(event) ?? [])]) {
      listener(...args);
    }
  }

  private send(event: string, args: unknown[]): void {
    if (!this.isConnected) {
      // What is emitted to no server reaches nobody (socket.io-client would
      // buffer it for the next connection; the game never relies on that)
      return;
    }
    const callback: unknown = args[args.length - 1];
    if (typeof callback !== "function") {
      this.worker.postMessage({ type: "packet", packet: { type: "event", event, args } });
      return;
    }
    const ack_id: number = this.nextAckId++;
    this.pendingAcks.set(ack_id, callback as TListener);
    this.worker.postMessage({
      type: "packet",
      packet: { type: "event", event, args: args.slice(0, -1), ack_id },
    });
  }

  private onWorkerMessage(message: TLocalGameServerWorkerResponse): void {
    switch (message.type) {
      case "ready":
        return;
      case "failed":
        this.fail(message.message);
        return;
      case "packet":
        this.onPacket(message.packet);
        return;
    }
  }

  private onPacket(packet: TLocalServerPacket): void {
    switch (packet.type) {
      case "connected":
        this.isConnecting = false;
        this.isConnected = true;
        this.socketId = packet.socket_id;
        this.dispatch("connect", []);
        return;
      case "event":
        if (this.isConnected) {
          this.emitEvent([packet.event, ...packet.args]);
        }
        return;
      case "ack": {
        const callback: TListener | undefined = this.pendingAcks.get(packet.ack_id);
        this.pendingAcks.delete(packet.ack_id);
        callback?.(...packet.args);
        return;
      }
      case "disconnected":
        // Our own disconnect, already handled when it was sent
        return;
    }
  }

  private onDisconnected(reason: string): void {
    const wasConnected: boolean = this.isConnected;
    this.isConnected = false;
    this.isConnecting = false;
    this.socketId = undefined;
    this.pendingAcks.clear();
    if (wasConnected) {
      this.dispatch("disconnect", [reason]);
    }
  }

  /** The server could not start, or died: nothing will ever answer. */
  private fail(message: string): void {
    const wasConnected: boolean = this.isConnected;
    this.onDisconnected("transport error");
    if (!wasConnected) {
      this.dispatch("connect_error", [new Error(message)]);
    }
  }
}

export default LocalClientSocket;
