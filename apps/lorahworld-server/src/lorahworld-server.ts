import type { LorahworldServerConfig } from "@lorahworld/common/LorahworldServerConfig";
import type { PlayerAppearanceDefinition } from "@lorahworld/common/player";
import type {
  ClientToServerEvents,
  ServerToClientEvents,
} from "@lorahworld/common/SocketEvents";
import { Server as SocketIOServer } from "socket.io";
import ServerConfigLoader from "@/utils/config";

interface InterServerEvents {}

interface SocketData {
  uid: string;
  username: string;
  appearance: PlayerAppearanceDefinition;
}

export type Server = SocketIOServer<
  ClientToServerEvents,
  ServerToClientEvents,
  InterServerEvents,
  SocketData
>;

export default class LorahworldServer extends SocketIOServer<
  ClientToServerEvents,
  ServerToClientEvents
> {
  private static instance: LorahworldServer | null = null;
  public readonly config: LorahworldServerConfig;

  private constructor(config: LorahworldServerConfig) {
    super();
    this.config = config;
  }

  public static setupServer(): LorahworldServer {
    if (!LorahworldServer.instance) {
      const config = ServerConfigLoader.load();
      LorahworldServer.instance = new LorahworldServer(config);
    }
    return LorahworldServer.instance;
  }

  public static getServerReference(): LorahworldServer {
    if (!LorahworldServer.instance) {
      throw new Error("Failed to get reference! Server is not initialized!");
    }
    return LorahworldServer.instance;
  }
}

export type { LorahworldServer };
