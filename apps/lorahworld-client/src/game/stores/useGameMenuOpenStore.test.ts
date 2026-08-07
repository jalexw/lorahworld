import { beforeEach, describe, expect, test } from "bun:test";
import useGameMenuOpenStore from "./useGameMenuOpenStore";

const initialState = useGameMenuOpenStore.getState();

beforeEach(() => {
  useGameMenuOpenStore.setState({ ...initialState }, true);
});

describe("useGameMenuOpenStore", () => {
  test("starts closed", () => {
    expect(useGameMenuOpenStore.getState().open).toBe(false);
  });

  test("openMenu / closeMenu / setOpen toggle the menu", () => {
    useGameMenuOpenStore.getState().openMenu();
    expect(useGameMenuOpenStore.getState().open).toBe(true);

    useGameMenuOpenStore.getState().closeMenu();
    expect(useGameMenuOpenStore.getState().open).toBe(false);

    useGameMenuOpenStore.getState().setOpen(true);
    expect(useGameMenuOpenStore.getState().open).toBe(true);
  });

  // The store is module level, so it survives navigating from the game back to
  // the lobby: leaving through the menu's "Leave Game" button leaves `open`
  // true. The play page closes the menu on mount (and on unmount) so the next
  // join starts with the menu closed — see useCloseGameMenuOnLoadGame.
  test("closeMenu is idempotent, so resetting an already-closed menu is safe", () => {
    useGameMenuOpenStore.getState().openMenu();
    useGameMenuOpenStore.getState().closeMenu();
    useGameMenuOpenStore.getState().closeMenu();
    expect(useGameMenuOpenStore.getState().open).toBe(false);
  });

  test("every state change stamps lastStateModification", () => {
    const before = useGameMenuOpenStore.getState().lastStateModification;
    useGameMenuOpenStore.getState().openMenu();
    expect(
      useGameMenuOpenStore.getState().lastStateModification,
    ).toBeGreaterThanOrEqual(before);
  });
});
