import type { EmoteDefinition } from "../EmoteDefinition";

export const WAVE_EMOTE: EmoteDefinition = {
  id: "wave",
  display_name: "Wave",
  description: "Raise a hand and wave hello (or goodbye) — on the move, too.",
  chat_action: "waves.",
  aliases: ["hello", "hi", "bye"],
  playback: "once",
  upper_body: true,
};
