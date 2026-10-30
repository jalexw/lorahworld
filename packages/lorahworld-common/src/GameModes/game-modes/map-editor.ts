import type { GameModeDefinition } from "../GameModeDefinition";

export const MAP_EDITOR_GAME_MODE: GameModeDefinition = {
  id: "map-editor",
  display_name: "Map Editor",
  description:
    "An admin's building mode: fly through everything, unharmed and ignored by monsters, placing any block without carrying it, breaking any block at a touch, setting down whole pre-made structures and raising, lowering, flattening or smoothing the ground — even where building is disabled (P opens the map editor).",
  movement: "noclip_flight",
  visible: true,
  tangible: false,
  interacts: false,
  invulnerable: true,
  edits_map: true,
  admin_only: true,
};
