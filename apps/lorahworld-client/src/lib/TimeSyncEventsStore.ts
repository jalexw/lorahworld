import type { WorldTimeSyncEvent } from "@lorahworld/common/SocketEvents";
import type { WorldId } from "@lorahworld/common/WorldDefinition";

export interface ITimeSyncEventsStore {
  storeEvent(e: WorldTimeSyncEvent): void;
  getLatestEvent(world_id: WorldId): WorldTimeSyncEvent | null;
}

export class TimeSyncEventsStore {
  private readonly latestSyncEventForWorldMap: Map<WorldId, WorldTimeSyncEvent | undefined> = new Map();

  public storeEvent(e: WorldTimeSyncEvent): void {
    const world: WorldId = e.world;
    const latestSyncEventForWorld: WorldTimeSyncEvent | undefined = this.latestSyncEventForWorldMap.get(world) ?? undefined;

    const upsetLatestSyncEventForWorld = (): void => {
      this.latestSyncEventForWorldMap.set(world, e);
      return;
    }

    if (typeof latestSyncEventForWorld === "undefined" || !latestSyncEventForWorld) {
      // No sync event has been stored yet, store this one.
      upsetLatestSyncEventForWorld();
    } else {
      if (e.server_tick > latestSyncEventForWorld.server_tick) {
        upsetLatestSyncEventForWorld();
      }
    }
  }

  public getLatestEvent(world_id: WorldId): WorldTimeSyncEvent | null {
    if (typeof world_id !== 'string' || !world_id) {
      throw new TypeError(
        "Missing world_id to retrieve latest time sync event for!"
        + " "
        + "Usage: getLatestEvent(world_id)"
      );
    }

    if (!this.latestSyncEventForWorldMap.has(world_id)) {
      return null;
    }
    const lastEvent: WorldTimeSyncEvent | undefined = this.latestSyncEventForWorldMap.get(world_id);
    if (!lastEvent) {
      return null;
    }
    return lastEvent satisfies WorldTimeSyncEvent;
  }
}

export default TimeSyncEventsStore;
