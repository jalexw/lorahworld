// Game modes — how a player takes part in the world (survival, spectator):
// the registry the simulation, the wire and the chat command read.

export {
  gameModeIds,
  DEFAULT_GAME_MODE_ID,
  isGameModeId,
  createGameModeIdSchema,
} from "./GameModeId";
export type { GameModeId } from "./GameModeId";
export type { GameModeDefinition } from "./GameModeDefinition";
export {
  GAME_MODES,
  getGameModeDefinition,
  listGameModeDefinitions,
} from "./game-mode-registry";
export { SURVIVAL_GAME_MODE } from "./game-modes/survival";
export { SPECTATOR_GAME_MODE } from "./game-modes/spectator";
export {
  WORLD_INTERACTION_INPUT_TYPES,
  isWorldInteractionInputType,
  type TWorldInteractionInputType,
} from "./world-interaction-inputs";
