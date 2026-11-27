import type { EmoteDefinition } from "../EmoteDefinition";

export const DANCE_EMOTE: EmoteDefinition = {
  id: "dance",
  display_name: "Dance",
  description: "Dance a merry jig, again and again, until you move off.",
  chat_action: "starts dancing.",
  aliases: ["jig"],
  playback: "loop",
  upper_body: false,
};
