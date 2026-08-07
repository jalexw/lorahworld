import { beforeEach, describe, expect, test } from "bun:test";
import usePlayerMovementsStore from "./usePlayerMovementsStore";

const UID = "123e4567-e89b-12d3-a456-426614174000";

describe("usePlayerMovementsStore", () => {
  beforeEach(() => {
    usePlayerMovementsStore.setState({ player_positions: {} });
  });

  test("setPlayerMovement records the movement", () => {
    usePlayerMovementsStore
      .getState()
      .setPlayerMovement(UID, 1, 1000, "lorahworld", [1, 2, 3], [0, 0, 0]);

    const movement =
      usePlayerMovementsStore.getState().player_positions[UID];
    expect(movement).toBeDefined();
    expect(movement?.position).toEqual([1, 2, 3]);
  });

  test("clearPlayerMovement removes the movement and notifies subscribers", () => {
    usePlayerMovementsStore
      .getState()
      .setPlayerMovement(UID, 1, 1000, "lorahworld", [1, 2, 3], [0, 0, 0]);

    // Subscribe the same way usePlayerHasSpawned / useWatchPlayerMovement do:
    // through a selector on the player's entry.
    const seen: Array<boolean> = [];
    const unsubscribe = usePlayerMovementsStore.subscribe(
      (state) => Boolean(state.player_positions[UID]),
      (hasMovement) => {
        seen.push(hasMovement);
      },
    );

    usePlayerMovementsStore.getState().clearPlayerMovement(UID);
    unsubscribe();

    expect(usePlayerMovementsStore.getState().player_positions[UID]).toBe(
      undefined,
    );
    // The selector-level subscriber must observe the entry disappearing —
    // this is what un-renders a player when their movement data is cleared.
    expect(seen).toEqual([false]);
  });

  test("rejects invalid uids", () => {
    expect(() =>
      usePlayerMovementsStore.getState().clearPlayerMovement("not-a-uuid"),
    ).toThrow(TypeError);
  });
});
