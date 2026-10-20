import { beforeEach, describe, expect, test } from "bun:test";
import { createDefaultPlayerStats } from "@lorahworld/common/PlayerStats";
import usePlayerStatesStore, {
  reuseIfShallowEqual,
  reuseStatusEffectsIfEqual,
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

describe("stat block identity across broadcasts", () => {
  beforeEach(() => {
    usePlayerStatesStore.setState({ player_states: {} });
  });

  test("an unchanged stat block keeps its identity, so selectors reading it skip re-rendering", () => {
    const { setPlayerState } = usePlayerStatesStore.getState();
    setPlayerState(UID, playerStateAt(1));
    const first = usePlayerStatesStore.getState().player_states[UID]!.stats;
    // Every broadcast carries a freshly parsed (equal) stat block
    setPlayerState(UID, playerStateAt(2));
    expect(usePlayerStatesStore.getState().player_states[UID]!.stats).toBe(first);

    const changed = { ...playerStateAt(3), stats: { ...createDefaultPlayerStats(), attack: 99 } };
    setPlayerState(UID, changed);
    expect(usePlayerStatesStore.getState().player_states[UID]!.stats).toBe(changed.stats);
  });

  test("reuseIfShallowEqual compares keys and values", () => {
    const previous = { a: 1, b: 2 };
    expect(reuseIfShallowEqual(previous, { a: 1, b: 2 })).toBe(previous);
    const next = { a: 1, b: 3 };
    expect(reuseIfShallowEqual(previous, next)).toBe(next);
    const wider = { a: 1, b: 2, c: 3 };
    expect(reuseIfShallowEqual(previous, wider)).toBe(wider);
    expect(reuseIfShallowEqual(undefined, next)).toBe(next);
  });
});

describe("status effects across broadcasts", () => {
  beforeEach(() => {
    usePlayerStatesStore.setState({ player_states: {} });
  });

  test("an unchanged list keeps its identity, a changed one is replaced, and none is undefined", () => {
    const { setPlayerState } = usePlayerStatesStore.getState();
    const haste = { effect_id: "haste" as const, expires_tick: 400, magnitude: 0.35 };
    setPlayerState(UID, { ...playerStateAt(1), status_effects: [haste] });
    const first = usePlayerStatesStore.getState().player_states[UID]!.status_effects;
    expect(first).toEqual([haste]);
    setPlayerState(UID, { ...playerStateAt(2), status_effects: [{ ...haste }] });
    expect(usePlayerStatesStore.getState().player_states[UID]!.status_effects).toBe(first);
    setPlayerState(UID, { ...playerStateAt(3), status_effects: [{ ...haste, expires_tick: 800 }] });
    expect(usePlayerStatesStore.getState().player_states[UID]!.status_effects).not.toBe(first);
    setPlayerState(UID, playerStateAt(4));
    expect(usePlayerStatesStore.getState().player_states[UID]!.status_effects).toBeUndefined();
  });

  test("reuseStatusEffectsIfEqual compares effect, expiry and magnitude in order", () => {
    const previous = [{ effect_id: "lumen" as const, expires_tick: 10 }];
    expect(reuseStatusEffectsIfEqual(previous, [{ effect_id: "lumen", expires_tick: 10 }])).toBe(previous);
    expect(reuseStatusEffectsIfEqual(previous, [{ effect_id: "lumen", expires_tick: 11 }])).not.toBe(previous);
    expect(reuseStatusEffectsIfEqual(previous, [])).toBeUndefined();
    expect(reuseStatusEffectsIfEqual(undefined, undefined)).toBeUndefined();
  });
});
