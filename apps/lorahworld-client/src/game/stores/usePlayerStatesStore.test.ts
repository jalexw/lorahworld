import { beforeEach, describe, expect, test } from "bun:test";
import usePlayerStatesStore from "./usePlayerStatesStore";

const UID = crypto.randomUUID();

describe("usePlayerStatesStore", () => {
  beforeEach(() => {
    usePlayerStatesStore.setState({ player_states: {} });
  });

  test("setPlayerState records health and mana", () => {
    usePlayerStatesStore.getState().setPlayerState(UID, 7, 42, 13);

    const state = usePlayerStatesStore.getState().player_states[UID];
    expect(state).toEqual({ server_tick: 7, health: 42, mana: 13 });
  });

  test("clearPlayerState removes the entry and notifies subscribers", () => {
    usePlayerStatesStore.getState().setPlayerState(UID, 7, 42, 13);

    // Subscribe the way a remote player's overhead health bar does: through
    // a selector on the player's own entry.
    const seen: Array<boolean> = [];
    const unsubscribe = usePlayerStatesStore.subscribe(
      (state) => Boolean(state.player_states[UID]),
      (hasState) => {
        seen.push(hasState);
      },
    );

    usePlayerStatesStore.getState().clearPlayerState(UID);
    unsubscribe();

    expect(usePlayerStatesStore.getState().player_states[UID]).toBe(undefined);
    expect(seen).toEqual([false]);
  });

  test("rejects invalid uids", () => {
    expect(() =>
      usePlayerStatesStore.getState().setPlayerState("not-a-uuid", 1, 1, 1),
    ).toThrow(TypeError);
    expect(() =>
      usePlayerStatesStore.getState().clearPlayerState("not-a-uuid"),
    ).toThrow(TypeError);
  });
});
