// ServerPlayerListBroadcaster.ts
//
// Keeps every connected client's player list current: whenever who is
// connected, or who is playing where, changes, the whole list goes out
// again to every socket (`serverPlayerList`) — a moment later, so a burst
// of changes (a world swap's leave and join, a world deleted under a crowd)
// sends one list. The list is small (a player list of a few dozen at most),
// so resending it whole is simpler than diffing, and a client that missed
// one is put right by the next.

import type { AnnounceServerPlayerListEvent } from "@lorahworld/common/SocketEvents";
import type { ILogger } from "@lorahworld/common/ILogger";
import type { IGameServer } from "@/transport/GameServerTransport";
import type { IAdminStore } from "@/admin/IAdminStore";
import describeError from "@/utils/describeError";
import {
  buildServerPlayerList,
  type TServerPlayerListWorlds,
} from "./buildServerPlayerList";

/** How long after a change the list goes out, gathering the changes in between. */
export const SERVER_PLAYER_LIST_BROADCAST_DELAY_MS = 250 as const satisfies number;

export interface IServerPlayerListBroadcaster {
  /** Send everyone the list shortly (changes in the meantime send one). */
  schedule(): void;
  /** Send nothing more: the server is going down. */
  dispose(): void;
}

export interface IServerPlayerListBroadcasterOpts {
  server: IGameServer;
  worlds: TServerPlayerListWorlds;
  admins: IAdminStore;
  logger: ILogger;
  /** Unset: {@link SERVER_PLAYER_LIST_BROADCAST_DELAY_MS}. */
  delay_ms?: number;
}

export class ServerPlayerListBroadcaster implements IServerPlayerListBroadcaster {
  private readonly opts: IServerPlayerListBroadcasterOpts;
  private timer: ReturnType<typeof setTimeout> | null = null;
  // A list being built (the admin store is asked); a change meanwhile sends
  // another once it is out, so the last one sent is never stale
  private building: boolean = false;
  private changedWhileBuilding: boolean = false;
  private disposed: boolean = false;

  public constructor(opts: IServerPlayerListBroadcasterOpts) {
    this.opts = opts;
  }

  public schedule(): void {
    if (this.disposed) {
      return;
    }
    if (this.building) {
      this.changedWhileBuilding = true;
      return;
    }
    if (this.timer !== null) {
      return;
    }
    this.timer = setTimeout((): void => {
      this.timer = null;
      void this.broadcast();
    }, this.opts.delay_ms ?? SERVER_PLAYER_LIST_BROADCAST_DELAY_MS);
  }

  public dispose(): void {
    this.disposed = true;
    if (this.timer !== null) {
      clearTimeout(this.timer);
      this.timer = null;
    }
  }

  private async broadcast(): Promise<void> {
    this.building = true;
    try {
      const list: AnnounceServerPlayerListEvent = await buildServerPlayerList(
        this.opts.server,
        this.opts.worlds,
        this.opts.admins,
      );
      if (!this.disposed) {
        this.opts.server.emit("serverPlayerList", list);
      }
    } catch (e: unknown) {
      this.opts.logger.error(`Failed to send the server player list: ${describeError(e)}`);
    } finally {
      this.building = false;
      if (this.changedWhileBuilding) {
        this.changedWhileBuilding = false;
        this.schedule();
      }
    }
  }
}

export default ServerPlayerListBroadcaster;
