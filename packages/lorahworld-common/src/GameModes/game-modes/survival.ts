import type { GameModeDefinition } from "../GameModeDefinition";

export const SURVIVAL_GAME_MODE: GameModeDefinition = {
  id: "survival",
  display_name: "Survival",
  description: "The ordinary way to play: walk, fight, build and take your knocks.",
  movement: "walking",
  visible: true,
  tangible: true,
  interacts: true,
  invulnerable: false,
  edits_map: false,
  admin_only: false,
};
