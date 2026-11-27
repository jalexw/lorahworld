import type { EmoteDefinition } from "../EmoteDefinition";

export const BOW_EMOTE: EmoteDefinition = {
  id: "bow",
  display_name: "Bow",
  description: "Bow from the waist, one hand to the chest: a courteous greeting or thanks.",
  chat_action: "bows.",
  aliases: ["thanks"],
  playback: "once",
  upper_body: false,
};
