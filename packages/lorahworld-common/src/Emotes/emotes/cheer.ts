import type { EmoteDefinition } from "../EmoteDefinition";

export const CHEER_EMOTE: EmoteDefinition = {
  id: "cheer",
  display_name: "Cheer",
  description: "Throw both fists in the air and hop for joy.",
  chat_action: "cheers!",
  aliases: ["hooray", "yay"],
  playback: "once",
  upper_body: false,
};
