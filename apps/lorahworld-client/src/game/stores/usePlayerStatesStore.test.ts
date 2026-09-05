import { beforeEach, describe, expect, test } from "bun:test";
import { createDefaultPlayerStats } from "@lorahworld/common/PlayerStats";
import usePlayerStatesStore, {
  type PlayerStatesStoreItem,
} from "./usePlayerStatesStore";

const UID = crypto.randomUUID();

function playerStateAt(server_tick: number): PlayerStatesStoreItem {
  return {
    server_tick,
    health: 42,
    max_health: 100,
    mana: 13,
    max_mana: 100,
    stats: createDefaultPlayerStats(),
    friction_multiplier: 1,
  };
}

describe("usePlayerStatesStore", () => {
  beforeEach(() => {
    usePlayerStatesStore.setState({ player_states: {} });
  });

  test("setPlayerState records health, mana, their maximums and the stats", () => {
    usePlayerStatesStore.getState().setPlayerState(UID, playerStateAt(7));

    const state = usePlayerStatesStore.getState().player_states[UID];
    expect(state).toEqual(playerStateAt(7));
  });

  test("setPlayerState records the player's friction multiplier", () => {
    usePlayerStatesStore
      .getState()
      .setPlayerState(UID, { ...playerStateAt(7), friction_multiplier: 0 });

    expect(
      usePlayerStatesStore.getState().player_states[UID]?.friction_multiplier,
    ).toBe(0);
  });

  test("clearPlayerState removes the entry and notifies subscribers", () => {
    usePlayerStatesStore.getState().setPlayerState(UID, playerStateAt(7));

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
      usePlayerStatesStore
        .getState()
        .setPlayerState("not-a-uuid", playerStateAt(1)),
    ).toThrow(TypeError);
    expect(() =>
      usePlayerStatesStore.getState().clearPlayerState("not-a-uuid"),
    ).toThrow(TypeError);
  });
});
