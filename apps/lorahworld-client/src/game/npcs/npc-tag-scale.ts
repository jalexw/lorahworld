// npc-tag-scale.ts
//
// How big an NPC's name tag and quest marker are drawn: their full size
// from `NPC_TAG_FULL_SIZE_DISTANCE` away and beyond (shrinking with the
// distance like anything else in the world), and scaled down closer in so
// they keep that size on screen — a player stepping up to talk is not
// met by a name the width of the screen. Pure.

/** From this far away (camera to tag), the tags are drawn at full size. */
export const NPC_TAG_FULL_SIZE_DISTANCE = 9 as const satisfies number;
/** Never smaller than this share of full size (right up against the camera). */
const MIN_TAG_SCALE = 0.05 as const satisfies number;

/** The share of their full size the tags are drawn at, from the camera's distance to them. */
export function npcTagScale(camera_distance: number): number {
  if (!Number.isFinite(camera_distance)) {
    return 1;
  }
  return Math.min(1, Math.max(MIN_TAG_SCALE, camera_distance / NPC_TAG_FULL_SIZE_DISTANCE));
}
