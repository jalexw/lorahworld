import { beforeEach, describe, expect, test } from "bun:test";
import usePlayerSpawnDetailsStore from "./usePlayerSpawnDetailsStore";

const UID = "123e4567-e89b-12d3-a456-426614174000";

describe("usePlayerSpawnDetailsStore", () => {
  beforeEach(() => {
    usePlayerSpawnDetailsStore.setState({ player_spawn_details: {} });
  });

  test("setSpawnDetails records the spawn details", () => {
    usePlayerSpawnDetailsStore
      .getState()
      .setSpawnDetails(UID, "lorahworld", [4, 5, 6], 42);

    const details =
      usePlayerSpawnDetailsStore.getState().player_spawn_details[UID];
    expect(details).toBeDefined();
    expect(details?.spawn_location).toEqual([4, 5, 6]);
    expect(details?.spawn_time).toBe(42);
    expect(details?.world).toBe("lorahworld");
  });

  test("setSpawnDetails notifies subscribers", () => {
    // Selector-driven consumers (e.g. useControlledPlayerWorldId) only see
    // updates if the store produces a new state object per set.
    const seen: Array<string | undefined> = [];
    const unsubscribe = usePlayerSpawnDetailsStore.subscribe((state) => {
      seen.push(state.player_spawn_details[UID]?.world);
    });

    usePlayerSpawnDetailsStore
      .getState()
      .setSpawnDetails(UID, "lorahworld", [4, 5, 6], 42);
    unsubscribe();

    expect(seen).toEqual(["lorahworld"]);
  });

  test("rejects invalid uids", () => {
    expect(() =>
      usePlayerSpawnDetailsStore
        .getState()
        .setSpawnDetails("nope", "lorahworld", [0, 0, 0], 0),
    ).toThrow(TypeError);
  });
});
