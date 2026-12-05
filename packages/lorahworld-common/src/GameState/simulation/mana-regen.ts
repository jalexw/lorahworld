// mana-regen.ts
//
// Mana flowing back: every living player's pool refills at a steady rate per
// second, quickened by Clarity, never past their maximum.

import { MANA_REGEN_PER_SECOND } from "@/Combat/combat-constants";
import { getManaRegenMultiplier } from "@/StatusEffects/combat-effects";
import type { ILorahworldServerGameState } from "../game-state-schema";

/** One tick of mana regeneration for each of `livingPlayers`, in place. */
export function regeneratePlayerMana(
  state: ILorahworldServerGameState,
  livingPlayers: Iterable<string>,
  tickrate: number,
): void {
  const manaPerTick: number = MANA_REGEN_PER_SECOND / tickrate;
  for (const uid of livingPlayers) {
    const playerState = state.player_states[uid];
    if (!playerState || playerState.mana >= playerState.max_mana) {
      continue;
    }
    // Clarity quickens the flow
    playerState.mana = Math.min(
      playerState.max_mana,
      playerState.mana + manaPerTick * getManaRegenMultiplier(playerState.status_effects),
    );
  }
}

export default regeneratePlayerMana;
