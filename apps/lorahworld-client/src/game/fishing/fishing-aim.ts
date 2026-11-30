"use client";

// fishing-aim.ts
//
// Where the local player's fishing rod would cast: the crosshair's sight
// line (the same one blocks and NPCs are aimed with) followed to where it
// meets open water's surface, and that point checked by the very rule the
// server casts by (`checkFishingCast`: open water deep enough, within the
// rod's reach, nothing in the line's way from the rod's tip).

import {
  FISHING_CAST_REACH,
  FISHING_ROD_TIP_HEIGHT_FRACTION,
  checkFishingCast,
  raycastWaterSurface,
  type TFishingCastCheck,
} from "@lorahworld/common/Fishing";
import { getCharacterStandingHeight } from "@lorahworld/common/player";
import { computeAimSight } from "@/game/world/blocks/aimed-block-target";
import { getActiveWorldCollision } from "@/game/physics/active-world-collision";
import useSelectedCharacterStore from "@/hooks/useSelectedCharacterStore";

/** How far past the rod's reach the aim looks for water (the sight line starts beside the player). */
const FISHING_AIM_SLACK = 4;

/** Where a cast along the crosshair would land, or why it would not; null before there is a world. */
export function aimFishingCast(uid: string): TFishingCastCheck | null {
  const collision = getActiveWorldCollision();
  const sight = computeAimSight(uid);
  if (!collision || !sight) {
    return null;
  }
  const hit = raycastWaterSurface(
    collision,
    sight.origin,
    sight.direction,
    FISHING_CAST_REACH + sight.origin_distance_from_player + FISHING_AIM_SLACK,
  );
  if (!hit) {
    return { ok: false, reason: "no_water" };
  }
  const appearance = useSelectedCharacterStore.getState().character?.appearance;
  const [x, y, z] = sight.player;
  const rod_tip: [number, number, number] = [
    x,
    y + FISHING_ROD_TIP_HEIGHT_FRACTION * getCharacterStandingHeight(appearance),
    z,
  ];
  return checkFishingCast(collision, sight.player, rod_tip, hit[0], hit[2]);
}
