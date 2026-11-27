// emote-chat.ts
//
// Who reads an emote in their chat (pure): everyone within sight of the
// performer — the performer included — and nobody across the world, so a
// dance at the far end of the map does not fill the chat of everyone
// else.

/** How far off an onlooker still reads an emote in the chat (world units). */
export const EMOTE_CHAT_RANGE = 48 as const satisfies number;

type TPosition = readonly [number, number, number];

/**
 * Whether the local player's chat words an emote: their own always; anyone
 * else's when both are placed and within {@link EMOTE_CHAT_RANGE}.
 */
export function isEmoteWithinChatRange(
  performer_uid: string,
  local_uid: string,
  performer_position: TPosition | null,
  local_position: TPosition | null,
): boolean {
  if (performer_uid === local_uid) {
    return true;
  }
  if (!performer_position || !local_position) {
    return false;
  }
  return (
    Math.hypot(
      performer_position[0] - local_position[0],
      performer_position[1] - local_position[1],
      performer_position[2] - local_position[2],
    ) <= EMOTE_CHAT_RANGE
  );
}
