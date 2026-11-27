import type { EmoteDefinition } from "../EmoteDefinition";

export const CLAP_EMOTE: EmoteDefinition = {
  id: "clap",
  display_name: "Clap",
  description: "Applaud a good show — on the move, too.",
  chat_action: "claps.",
  aliases: ["applaud"],
  playback: "once",
  upper_body: true,
};
