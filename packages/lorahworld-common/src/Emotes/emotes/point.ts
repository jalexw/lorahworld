import type { EmoteDefinition } from "../EmoteDefinition";

export const POINT_EMOTE: EmoteDefinition = {
  id: "point",
  display_name: "Point",
  description: "Point straight ahead: over there! On the move, too.",
  chat_action: "points.",
  aliases: ["look"],
  playback: "once",
  upper_body: true,
};
