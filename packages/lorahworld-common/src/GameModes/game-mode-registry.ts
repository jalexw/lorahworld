// The game mode registry, assembled from `game-modes/`.

import type { GameModeDefinition } from "./GameModeDefinition";
import {
  DEFAULT_GAME_MODE_ID,
  gameModeIds,
  isGameModeId,
  type GameModeId,
} from "./GameModeId";
import { SURVIVAL_GAME_MODE } from "./game-modes/survival";
import { SPECTATOR_GAME_MODE } from "./game-modes/spectator";
import { MAP_EDITOR_GAME_MODE } from "./game-modes/map-editor";

export const GAME_MODES: Record<GameModeId, GameModeDefinition> = {
  survival: SURVIVAL_GAME_MODE,
  spectator: SPECTATOR_GAME_MODE,
  "map-editor": MAP_EDITOR_GAME_MODE,
};

/** A mode's definition; anything unknown (or absent) is the default mode. */
export function getGameModeDefinition(
  game_mode: GameModeId | null | undefined,
): GameModeDefinition {
  return GAME_MODES[isGameModeId(game_mode) ? game_mode : DEFAULT_GAME_MODE_ID];
}

export function listGameModeDefinitions(): readonly GameModeDefinition[] {
  return gameModeIds.map((game_mode) => GAME_MODES[game_mode]);
}
