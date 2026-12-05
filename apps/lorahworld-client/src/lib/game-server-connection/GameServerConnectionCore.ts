// GameServerConnectionCore.ts
//
// The socket under a GameServerConnection: opening it (or taking the one an
// offline game hands in), reporting connection trouble, timing incoming
// events for the frame profiler, connecting and disconnecting, and the
// latency ping. The requests themselves are added by the layers above it
// (see `GameServerConnection.ts`).

import type { GameServerConnectionSettingsFormData } from "../GameServerConnectionSettings";
import type { Socket } from "../Socket";
import { getFrameProfiler } from "@/game/perf/frame-profiler-instance";
import {
  instrumentSocketEventDispatch,
  type IEventDispatchingSocket,
} from "@/game/perf/socket-event-profiling";
import type {
  GameServerConnectionAuth,
  GameServerConnectionHandlers,
} from "./GameServerConnectionAuth";
import { openGameServerSocket } from "./open-game-server-socket";

export abstract class GameServerConnectionCore {
  protected readonly server: Socket;
  protected readonly game_server_url: string;
  protected readonly game_server_password: string | undefined;
  protected readonly debug: boolean;

  /**
   * @param createSocket Supplies the socket instead of opening a Socket.IO
   * connection to `settings.game_server_url` — how a game played offline
   * hands in its socket to the local game server (`offline/`). `auth` is
   * then unused: whoever made the socket has introduced the player.
   */
  public constructor(
    settings: GameServerConnectionSettingsFormData,
    auth: GameServerConnectionAuth,
    handlers?: GameServerConnectionHandlers,
    createSocket?: () => Socket,
  ) {
    this.game_server_url = settings.game_server_url;
    this.game_server_password = settings.game_server_password;
    this.debug = settings.debug;
    this.server = createSocket
      ? createSocket()
      : openGameServerSocket({
          game_server_url: this.game_server_url,
          auth,
          game_server_password: this.game_server_password,
          debug: this.debug,
        });
    if (this.debug) {
      this.server.on("connect", (): void => {
        console.log(
          `[GameServerConnection] Connected to '${this.game_server_url}' (socket id: '${this.server.id}')`,
        );
      });
      this.server.on("disconnect", (reason: string): void => {
        console.log(
          `[GameServerConnection] Disconnected from '${this.game_server_url}': ${reason}`,
        );
      });
    }
    // Time every incoming event's handlers (and the React re-render they
    // trigger) for the frame profiler — see game/perf.
    instrumentSocketEventDispatch(
      this.server as unknown as IEventDispatchingSocket,
      getFrameProfiler(),
    );
    // Always reported (not just in debug mode): a rejected handshake — wrong
    // game server password, bad access token — is otherwise invisible, and the
    // client would sit on the loading screen forever.
    this.server.on("connect_error", (e: Error): void => {
      console.error(
        `[GameServerConnection] Connection error for '${this.game_server_url}':`,
        e,
      );
      handlers?.onConnectError?.(e);
    });
    this.connect();
  }

  public get io(): Socket {
    return this.server;
  }

  public connect() {
    this.io.connect();
    return;
  }

  /**
   * Close the socket. The server treats the disconnect like a `playerLeave`,
   * so anything this connection had in a world is dropped.
   */
  public disconnect(): void {
    this.io.disconnect();
    return;
  }

  /**
   * Measure the round-trip latency to the server: resolves with the elapsed
   * milliseconds once the server acknowledges the chatPing, or rejects if no
   * acknowledgement arrives within timeoutMs.
   */
  public ping(timeoutMs: number): Promise<number> {
    const started: number = performance.now();
    return new Promise((resolve, reject): void => {
      this.io.timeout(timeoutMs).emit("chatPing", (err: Error | null): void => {
        if (err) {
          reject(new Error(`No response from the server within ${timeoutMs}ms.`));
          return;
        }
        resolve(performance.now() - started);
      });
    });
  }
}

export default GameServerConnectionCore;
