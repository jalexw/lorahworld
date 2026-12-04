import { describe, expect, test } from "bun:test";
import type { Character, PersistedCharacterState } from "@lorahworld/common/player";
import { DefaultCharacterAppearance } from "@lorahworld/common/player";
import type { IPendingWorldSwap } from "./PendingWorldSwaps";
import {
  buildWorldJoinRequest,
  chooseJoinWorld,
  isLeftoverTutorialSave,
  type IJoinDestinationInput,
} from "./join-destination";

const swapTo = (world_id: string): IPendingWorldSwap => ({
  world_id,
  arrival_position: [4, 5, 6],
  expires_at_ms: 1,
});

function input(overrides: Partial<IJoinDestinationInput>): IJoinDestinationInput {
  return {
    route: { kind: "world" },
    tutorial_world_id: "tutorial",
    pending_swap: null,
    default_world_id: "lorahworld",
    isClosing: () => false,
    ...overrides,
  };
}

describe("chooseJoinWorld", () => {
  test("lands in the default world, a pending swap's destination or the tutorial", () => {
    expect(chooseJoinWorld(input({}))).toEqual({ world_id: "lorahworld" });
    expect(chooseJoinWorld(input({ pending_swap: swapTo("dungeon-1") }))).toEqual({
      world_id: "dungeon-1",
    });
    expect(chooseJoinWorld(input({ route: { kind: "tutorial" } }))).toEqual({
      world_id: "tutorial",
    });
  });

  test("gives up a swap destination being deleted for the default world", () => {
    const isClosing = (world_id: string): boolean => world_id !== "lorahworld";
    expect(chooseJoinWorld(input({ pending_swap: swapTo("dungeon-1"), isClosing }))).toEqual({
      world_id: "lorahworld",
      abandoned_swap_world_id: "dungeon-1",
    });
    // The tutorial and the default world are the caller's to refuse
    expect(chooseJoinWorld(input({ route: { kind: "tutorial" }, isClosing }))).toEqual({
      world_id: "tutorial",
    });
  });
});

describe("isLeftoverTutorialSave", () => {
  const savedIn = (world_id: string): PersistedCharacterState =>
    ({ location: { world_id } }) as unknown as PersistedCharacterState;

  test("is a save in the tutorial once the character is done with it", () => {
    expect(isLeftoverTutorialSave("completed", "tutorial", savedIn("tutorial"))).toBe(true);
    expect(isLeftoverTutorialSave("pending", "tutorial", savedIn("tutorial"))).toBe(false);
    expect(isLeftoverTutorialSave("completed", "tutorial", savedIn("lorahworld"))).toBe(false);
    expect(isLeftoverTutorialSave("completed", null, savedIn("tutorial"))).toBe(false);
    expect(isLeftoverTutorialSave(null, "tutorial", null)).toBe(false);
  });
});

describe("buildWorldJoinRequest", () => {
  const character = {
    character_id: "c",
    owner_uid: "u",
    name: "Ada",
    appearance: DefaultCharacterAppearance,
  } as unknown as Character;

  test("carries the swap's arrival, the modes and the party", () => {
    expect(
      buildWorldJoinRequest({
        uid: "u",
        character,
        persisted_state: null,
        world_id: "dungeon-1",
        pending_swap: swapTo("dungeon-1"),
        modes: { god_mode: true, game_mode: "spectator" },
        party_id: "p",
      }),
    ).toEqual({
      type: "join",
      uid: "u",
      character,
      persisted_state: null,
      arrival_position: [4, 5, 6],
      god_mode: true,
      game_mode: "spectator",
      party_id: "p",
    });
  });

  test("drops an arrival meant for a world the join fell back from", () => {
    expect(
      buildWorldJoinRequest({
        uid: "u",
        character,
        persisted_state: null,
        world_id: "lorahworld",
        pending_swap: swapTo("dungeon-1"),
        modes: {},
        party_id: null,
      }),
    ).toEqual({ type: "join", uid: "u", character, persisted_state: null });
  });
});
