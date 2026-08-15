import { beforeEach, describe, expect, test } from "bun:test";
import usePlayerAppearancesStore from "./usePlayerAppearancesStore";
import { DefaultCharacterAppearance } from "@lorahworld/common/player";

const UID = crypto.randomUUID();

describe("usePlayerAppearancesStore", () => {
  beforeEach(() => {
    usePlayerAppearancesStore.setState({ appearances: {} });
  });

  test("setPlayerAppearance records the appearance and notifies subscribers", () => {
    // Regression: the store used to mutate its record in place and return the
    // same state object, so zustand never notified subscribers — remote
    // player models would render with a stale (or missing) appearance.
    const seen: Array<boolean> = [];
    const unsubscribe = usePlayerAppearancesStore.subscribe((state) => {
      seen.push(Boolean(state.appearances[UID]));
    });

    usePlayerAppearancesStore
      .getState()
      .setPlayerAppearance(UID, DefaultCharacterAppearance);
    unsubscribe();

    expect(usePlayerAppearancesStore.getState().appearances[UID]).toEqual(
      DefaultCharacterAppearance,
    );
    expect(seen).toEqual([true]);
  });

  test("removePlayerAppearance drops the entry", () => {
    usePlayerAppearancesStore
      .getState()
      .setPlayerAppearance(UID, DefaultCharacterAppearance);

    usePlayerAppearancesStore.getState().removePlayerAppearance(UID);

    expect(usePlayerAppearancesStore.getState().appearances[UID]).toBe(
      undefined,
    );
  });

  test("rejects invalid uids", () => {
    expect(() =>
      usePlayerAppearancesStore
        .getState()
        .setPlayerAppearance("not-a-uuid", DefaultCharacterAppearance),
    ).toThrow(TypeError);
    expect(() =>
      usePlayerAppearancesStore.getState().removePlayerAppearance("not-a-uuid"),
    ).toThrow(TypeError);
  });
});
