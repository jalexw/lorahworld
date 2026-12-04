import { describe, expect, test } from "bun:test";
import { MANA_REGEN_PER_SECOND } from "@/Combat/combat-constants";
import createDefaultGameState from "../createDefaultGameState";
import type { ILorahworldServerGameState } from "../game-state-schema";
import { regeneratePlayerMana } from "./mana-regen";

const UID = "11111111-1111-4111-8111-111111111111";

function stateWithMana(mana: number, max_mana: number = 100): ILorahworldServerGameState {
  const state = createDefaultGameState("example");
  state.player_states[UID] = { uid: UID, health: 10, max_health: 10, mana, max_mana };
  return state;
}

describe("regeneratePlayerMana", () => {
  test("refills one tick's worth of mana", () => {
    const state = stateWithMana(10);
    regeneratePlayerMana(state, [UID], 40);
    expect(state.player_states[UID]?.mana).toBeCloseTo(10 + MANA_REGEN_PER_SECOND / 40);
  });

  test("never past the maximum", () => {
    const state = stateWithMana(99.99);
    regeneratePlayerMana(state, [UID], 1);
    expect(state.player_states[UID]?.mana).toBe(100);
  });

  test("only for the players named", () => {
    const state = stateWithMana(10);
    regeneratePlayerMana(state, [], 40);
    expect(state.player_states[UID]?.mana).toBe(10);
  });
});
