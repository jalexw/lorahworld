import { beforeEach, describe, expect, test } from "bun:test";
import type { AnnounceMobStateEvent } from "@lorahworld/common/SocketEvents";
import useMobsStore from "./useMobsStore";

const MOB_ID = "33333333-3333-4333-8333-333333333333";

function snapshot(server_tick: number, extra: Partial<AnnounceMobStateEvent> = {}): AnnounceMobStateEvent {
  return {
    type: "mobStateUpdated",
    world: "default",
    mob_id: MOB_ID,
    mob_type_id: "sheep",
    variant_id: "white",
    position: [0, 0, 0],
    velocity: [0, 0, 0],
    health: 14,
    max_health: 14,
    facing_yaw: 0,
    server_tick,
    server_timestamp: server_tick * 25,
    ...extra,
  };
}

describe("useMobsStore", () => {
  beforeEach(() => {
    useMobsStore.getState().clearMobs();
  });

  test("keeps a sheep's shorn flag while the server says it is shorn, and drops it once regrown", () => {
    const store = useMobsStore.getState();
    store.setMobState(snapshot(1));
    expect(useMobsStore.getState().mobs[MOB_ID]?.shorn).toBeUndefined();
    store.setMobState(snapshot(2, { shorn: true }));
    expect(useMobsStore.getState().mobs[MOB_ID]?.shorn).toBeTrue();
    store.setMobState(snapshot(3));
    expect(useMobsStore.getState().mobs[MOB_ID]).not.toHaveProperty("shorn");
  });
});
