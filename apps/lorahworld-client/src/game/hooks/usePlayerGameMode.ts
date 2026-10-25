"use client";

// usePlayerGameMode.ts
//
// The game mode the server says a player is in (see
// `@lorahworld/common/GameModes`), read off their per-tick
// `playerStateUpdated` — survival until told otherwise. The controls, the
// HUD and the world rendering read the mode's flags (does the player act on
// the world, are they seen), never its id.

import {
  getGameModeDefinition,
  type GameModeDefinition,
} from "@lorahworld/common/GameModes";
import usePlayerStatesStore from "@/stores/usePlayerStatesStore";

/** A player's game mode right now, outside React (the frame loop, the controls). */
export function readPlayerGameMode(uid: string): GameModeDefinition {
  return getGameModeDefinition(usePlayerStatesStore.getState().player_states[uid]?.game_mode);
}

/** A player's game mode, re-rendering when it changes (not every tick). */
export default function usePlayerGameMode(uid: string): GameModeDefinition {
  const game_mode = usePlayerStatesStore((state) => state.player_states[uid]?.game_mode);
  return getGameModeDefinition(game_mode);
}
