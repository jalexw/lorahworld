import type { ItemTypeId } from "@lorahworld/common/Inventory";

/**
 * How far a held item tilts forward (toward +Z, the direction the character
 * faces) from the arm's resting "straight down" orientation, so the item is
 * carried at a natural diagonal instead of pointing straight up.
 *
 * `0` keeps the item in line with the arm; larger values swing it closer to
 * perpendicular with the arm (a half turn, `Math.PI / 2`, is horizontal).
 */
export const DEFAULT_HELD_ITEM_FORWARD_TILT_RADIANS: number = 0.5;

/**
 * Per-item-type overrides of the forward tilt, for item types that read
 * better in-hand at their own angle. Item types absent from this record are
 * held at {@link DEFAULT_HELD_ITEM_FORWARD_TILT_RADIANS}.
 */
const HELD_ITEM_FORWARD_TILT_RADIANS: Partial<Record<ItemTypeId, number>> = {
  // Held closer to perpendicular with the arm, so the stick reads as carried
  // ready to swing rather than shouldered.
  tree_stick: 0.85,
  // Carried like the stick, edge forward, ready to chop.
  stone_axe: 0.85,
  // Carried more upright than the default so the ember rides above the hand
  // like a torch.
  fire_staff: 0.35,
  // Same carry as the fire staff, so switching staves does not change the
  // hand's angle
  water_staff: 0.35,
};

/** The forward tilt (in radians) an item of this type is held at. */
export function getHeldItemForwardTiltRadians(
  item_type_id: ItemTypeId,
): number {
  return (
    HELD_ITEM_FORWARD_TILT_RADIANS[item_type_id] ??
    DEFAULT_HELD_ITEM_FORWARD_TILT_RADIANS
  );
}
