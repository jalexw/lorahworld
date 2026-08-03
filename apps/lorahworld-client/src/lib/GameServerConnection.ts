import { io, type Socket } from "socket.io-client";
import type { JoinGameRequest } from "@lorahworld/common/JoinGameRequest";
import type {
  ClientToServerEvents,
  CreateCharacterRequest,
  DeleteCharacterRequest,
  ServerToClientEvents,
  UpdateCharacterAppearanceRequest,
} from "@lorahworld/common/SocketEvents";
import type { ClientControlsInput } from "@lorahworld/common/ClientControlsInput";
import type { QueryTerrainRequest } from "@lorahworld/common/Terrain";
import type { GameServerConnectionSettingsFormData } from "./GameServerConnectionSettings";
import type { WorldId } from "@lorahworld/common/WorldDefinition";

/**
 * Resolves a fresh access token (JWT string) scoped to the game server's
 * audience. Invoked by Socket.IO on every (re)connection so an expired token is
 * never reused.
 */
export type AccessTokenProvider = () => Promise<string>;

/**
 * DEV ONLY: self-declared uid sent raw in the handshake instead of an access
 * token. Only useful against a game server running with
 * DANGEROUSLY_ALLOW_INSECURE_UID_AUTH=true.
 */
export interface InsecureDevUidHandshake {
  insecure_dev_uid: string;
}

export type GameServerConnectionAuth =
  | AccessTokenProvider
  | InsecureDevUidHandshake;

class GameServerConnection {
  protected readonly server: Socket<ServerToClientEvents, ClientToServerEvents>;
  protected readonly game_server_url: string;
  protected readonly game_server_password: string | undefined;
  protected readonly debug: boolean;

  public constructor(
    settings: GameServerConnectionSettingsFormData,
    auth: GameServerConnectionAuth,
  ) {
    this.game_server_url = settings.game_server_url;
    this.game_server_password = settings.game_server_password;
    this.debug = settings.debug;
    this.server = io(this.game_server_url, {
      path: "/lorahworld.socket/",
      autoConnect: false,
      // Re-evaluated on every (re)connection: acquire a fresh access token and
      // hand it to the server, which validates it during the handshake (or, in
      // insecure dev mode, hand over the self-declared uid).
      auth: (cb: (data: { token: string } | { uid: string }) => void): void => {
        if (typeof auth !== "function") {
          console.warn(
            "[GameServerConnection] INSECURE DEV UID AUTH: sending self-declared uid in handshake.",
          );
          cb({ uid: auth.insecure_dev_uid });
          return;
        }
        if (this.debug) {
          console.log(
            "[GameServerConnection] Acquiring access token for handshake...",
          );
        }
        auth()
          .then((token: string): void => cb({ token }))
          .catch((e: unknown): void => {
            console.error(
              "[GameServerConnection] Failed to acquire access token for connection:",
              e,
            );
            // Still complete the handshake so the server can reject it cleanly.
            cb({ token: "" });
          });
      },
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
      this.server.on("connect_error", (e: Error): void => {
        console.error(
          `[GameServerConnection] Connection error for '${this.game_server_url}':`,
          e,
        );
      });
    }
    this.connect();
  }

  public get io(): Socket<ServerToClientEvents, ClientToServerEvents> {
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

  public joinGame(joinGame: JoinGameRequest): void {
    this.io.emit("playerJoin", joinGame);
  }

  public leaveGame(): void {
    this.io.emit("playerLeave");
    return;
  }

  public sendInputs(playerMoveInputEvent: ClientControlsInput): void {
    this.io.emit("playerMove", playerMoveInputEvent);
    return;
  }

  public queryTerrain(query: QueryTerrainRequest): void {
    this.io.emit("queryTerrain", query);
    return;
  }

  public queryPlayer(uid: string): void {
    this.io.emit('queryPlayer', uid);
    return;
  }

  public queryServerPlayerList(): void {
    this.io.emit('queryServerPlayerList');
    return;
  }

  public queryServerConfig(): void {
    this.io.emit('queryServerConfig');
    return;
  }

  public queryWorldPlayerList(world_id: WorldId): void {
    this.io.emit('queryWorldPlayerList', world_id);
    return;
  }

  public queryMyCharacters(): void {
    this.io.emit('queryMyCharacters');
    return;
  }

  public createCharacter(request: CreateCharacterRequest): void {
    this.io.emit('createCharacter', request);
    return;
  }

  public updateCharacterAppearance(
    request: UpdateCharacterAppearanceRequest,
  ): void {
    this.io.emit('updateCharacterAppearance', request);
    return;
  }

  public deleteCharacter(request: DeleteCharacterRequest): void {
    this.io.emit('deleteCharacter', request);
    return;
  }
}

export default GameServerConnection;
