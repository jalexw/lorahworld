import type { EmoteDefinition } from "../EmoteDefinition";

export const SIT_EMOTE: EmoteDefinition = {
  id: "sit",
  display_name: "Sit",
  description: "Sit down cross-legged on the ground and rest until you move off.",
  chat_action: "sits down.",
  aliases: ["rest"],
  playback: "loop",
  upper_body: false,
};
