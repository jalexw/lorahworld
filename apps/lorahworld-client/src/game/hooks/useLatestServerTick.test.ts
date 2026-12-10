import { describe, expect, test } from "bun:test";
import TimeSyncEventsStore from "@/lib/TimeSyncEventsStore";
import type { WorldTimeSyncEvent } from "@lorahworld/common/SocketEvents";
import { latestServerTick } from "./useLatestServerTick";

function timeSync(world: string, server_tick: number): WorldTimeSyncEvent {
  return {
    type: "timeSync",
    server_tick,
    server_time: 1,
    world,
    world_time: 0,
    day_length: 1_000,
    ground_friction: 6,
    air_friction: 1.2,
    atmosphere: "overworld",
    weather: "clear",
    building: "enabled",
  } as WorldTimeSyncEvent;
}

describe("latestServerTick", () => {
  test("the tick of the joined world's latest time sync", () => {
    const store = new TimeSyncEventsStore();
    store.storeEvent(timeSync("lorahworld", 40));
    store.storeEvent(timeSync("lorahworld", 41));
    store.storeEvent(timeSync("tutorial", 900));
    expect(latestServerTick(store, "lorahworld")).toBe(41);
  });

  test("null before any time sync, outside a world, or without a store", () => {
    const store = new TimeSyncEventsStore();
    expect(latestServerTick(store, "lorahworld")).toBeNull();
    store.storeEvent(timeSync("lorahworld", 40));
    expect(latestServerTick(store, null)).toBeNull();
    expect(latestServerTick(null, "lorahworld")).toBeNull();
  });
});
