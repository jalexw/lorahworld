import type { TimeSyncEvent } from "@lorahworld/common/SocketEvents";

export class TimeSyncEventsStore {
  // private max_events: number = 32;
  private events: TimeSyncEvent[] = [];
  private latestEvent: TimeSyncEvent | undefined = undefined;

  public storeEvent(e: TimeSyncEvent): void {
    if (typeof this.latestEvent === "undefined") {
      this.latestEvent = e;
    } else {
      if (e.serverTick > this.latestEvent.serverTick) {
        this.latestEvent = e;
      }
    }
    // this.events.push(e);
    // if (this.events.length > this.max_events) {
    //   this.events.shift();
    // }
  }

  public getLatestEvent(): TimeSyncEvent | null {
    if (this.events.length === 0) {
      return null;
    }
    const lastEvent = this.latestEvent;
    if (!lastEvent) return null;
    return lastEvent;
  }
}

export default TimeSyncEventsStore;
