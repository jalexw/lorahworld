import type { GameModeDefinition } from "../GameModeDefinition";

export const SPECTATOR_GAME_MODE: GameModeDefinition = {
  id: "spectator",
  display_name: "Spectator",
  description:
    "Fly through everything, unseen by other players and ignored by monsters, touching nothing (jump to rise, crouch to sink, sprint to fly faster).",
  movement: "noclip_flight",
  visible: false,
  tangible: false,
  interacts: false,
  invulnerable: true,
  edits_map: false,
  admin_only: false,
};
