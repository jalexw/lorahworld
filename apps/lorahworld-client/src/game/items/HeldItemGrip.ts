import type { ItemTypeId } from "@lorahworld/common/Inventory";
import { MAGIC_ITEM_GRIPS } from "./magic-item-grips";
import { FLASK_ITEM_TYPE_IDS } from "./potion-palettes";

/**
 * How a character holds an item of one type: the angle the item itself sits
 * at in the hand, and the "carry pose" the weapon arm takes to hold it.
 *
 * All angles are radians. The character faces +Z, so a forward tilt or raise
 * is toward +Z.
 */
export interface HeldItemGrip {
  /**
   * How far the item tips forward from vertical while the character stands
   * at rest — `0` keeps it upright, a quarter turn (`Math.PI / 2`) lays it
   * flat pointing forward. This is the angle of the item *in the world* at
   * rest: the third-person hand counter-rotates it by the carry pose below,
   * so raising the arm does not change it. The first-person view model tips
   * the item by the same angle relative to its hand.
   */
  forward_tilt_radians: number;
  /**
   * How far the weapon arm swings forward at the shoulder to carry the item,
   * on top of whatever the movement animation does — `0` lets the arm hang
   * at the side, larger values hold it out in front. Clips that take the arm
   * elsewhere (a jump, a swing, a cast) play without it, see
   * `AnimationClipConfig.carriesHeldItem`.
   */
  shoulder_raise_radians: number;
  /**
   * How far the forearm bends up at the elbow in the carry pose, again on
   * top of the movement animation. `0` keeps the arm straight.
   */
  elbow_bend_radians: number;
  /**
   * How much of the movement animation's own swing the carrying arm gives
   * up, 0 to 1: `0` lets the arm swing with the stride as an empty one
   * does, `1` holds it still in the carry pose. A long item swung through
   * a jog's full arm swing — the elbow bent near a right angle on top of
   * the carry — runs back through its bearer's shoulder and head, so the
   * long ones are held steady and only sway a little (see
   * `heldItemCarryPose`; `carried-item-clearance.test.ts` checks it).
   */
  arm_swing_damping: number;
}

/**
 * The grip for item types without their own entry: a modest forward tilt
 * with the arm hanging naturally, the way a block or a handful of berries is
 * carried.
 */
export const DEFAULT_HELD_ITEM_GRIP: HeldItemGrip = {
  forward_tilt_radians: 0.5,
  shoulder_raise_radians: 0,
  elbow_bend_radians: 0,
  arm_swing_damping: 0,
};

/**
 * How much of the stride's arm swing a long carried item's arm gives up:
 * enough that the swing left over never brings the item back through its
 * bearer, on any build.
 */
const LONG_ITEM_ARM_SWING_DAMPING = 0.85;

/**
 * Kept for callers that only need the tilt: the default forward tilt of
 * {@link DEFAULT_HELD_ITEM_GRIP}.
 */
export const DEFAULT_HELD_ITEM_FORWARD_TILT_RADIANS: number =
  DEFAULT_HELD_ITEM_GRIP.forward_tilt_radians;

/**
 * The carry pose the melee tools share, so switching between the stick and
 * the axe does not move the arm: held out a little ahead of the hip, the
 * forearm raised so the tool is carried rather than dangled.
 */
const MELEE_TOOL_CARRY_POSE = {
  shoulder_raise_radians: 0.35,
  elbow_bend_radians: 0.45,
  arm_swing_damping: LONG_ITEM_ARM_SWING_DAMPING,
} as const;

/**
 * The carry pose the weapons of war share — the sword and the battleaxe —
 * so swapping one for the other does not move the arm: held at the ready,
 * the arm out and the forearm level in front, the weapon angled up and
 * forward (each its own tilt) well clear of the bearer's shoulder and head
 * however they run.
 */
const WEAPON_CARRY_POSE = {
  shoulder_raise_radians: 0.5,
  elbow_bend_radians: 1.0,
  arm_swing_damping: LONG_ITEM_ARM_SWING_DAMPING,
} as const;

/**
 * The carry pose every staff shares, so switching staves does not move the
 * arm: the arm held well out in front with the forearm raised toward
 * horizontal, planting the staff upright ahead of the character.
 */
const STAFF_CARRY_POSE = {
  shoulder_raise_radians: 0.5,
  elbow_bend_radians: 0.6,
  arm_swing_damping: LONG_ITEM_ARM_SWING_DAMPING,
} as const;

/**
 * The carry pose the bows share: held by the grip at the side, the forearm
 * raised toward the front so the upper limb stands clear of the arm rather
 * than running up inside it. Drawing takes the arm elsewhere (the bow clips
 * opt out of the carry pose).
 */
const BOW_CARRY_POSE = {
  shoulder_raise_radians: 0.3,
  elbow_bend_radians: 0.75,
  arm_swing_damping: 0,
} as const;

/**
 * How far a carried bow leans forward from upright, so it reads as a bow
 * at the side rather than a stick. The third-person aim rights it in the
 * character's frame, and the first-person aim counters it (see
 * `firstPersonHeldItemPose`).
 */
export const BOW_FORWARD_TILT_RADIANS = 0.25 as const satisfies number;

/**
 * How far a carried fishing rod leans forward from upright: well out over
 * the water ahead, its tip clear of the angler's head.
 */
export const FISHING_ROD_FORWARD_TILT_RADIANS = 0.85 as const satisfies number;

/**
 * A flask (the glass flask, every potion) is held upright by its base, the
 * arm hanging like a block's, so the liquid sits level in it.
 */
const FLASK_GRIP: HeldItemGrip = {
  ...DEFAULT_HELD_ITEM_GRIP,
  forward_tilt_radians: 0.12,
};

/**
 * Per-item-type grips, for item types that read better in-hand at their own
 * angle or carried out in front. Item types absent from this record are held
 * with {@link DEFAULT_HELD_ITEM_GRIP}. Tune an item's carry here.
 */
const HELD_ITEM_GRIPS: Partial<Record<ItemTypeId, HeldItemGrip>> = {
  // Held nearly upright and carried ready to swing rather than shouldered.
  tree_stick: {
    forward_tilt_radians: 0.4,
    ...MELEE_TOOL_CARRY_POSE,
  },
  // Carried like the stick, haft near vertical with the edge leading, ready
  // to chop.
  stone_axe: {
    forward_tilt_radians: 0.4,
    ...MELEE_TOOL_CARRY_POSE,
  },
  // Carried like the axe, haft near vertical with the point leading, ready
  // to quarry.
  stone_pickaxe: {
    forward_tilt_radians: 0.4,
    ...MELEE_TOOL_CARRY_POSE,
  },
  // Carried like the axe, handle near vertical with the blade leading,
  // ready to till.
  hoe: {
    forward_tilt_radians: 0.4,
    ...MELEE_TOOL_CARRY_POSE,
  },
  // Held at the ready, the blade angled up and forward over the fist.
  iron_sword: {
    forward_tilt_radians: 0.7,
    ...WEAPON_CARRY_POSE,
  },
  // Held at the ready like the sword, the haft leaning a little further
  // forward so the heavy head rides out in front.
  iron_battleaxe: {
    forward_tilt_radians: 0.75,
    ...WEAPON_CARRY_POSE,
  },
  // Held upright so the ember rides above the hand like a torch, the arm out
  // in front.
  fire_staff: {
    forward_tilt_radians: 0.2,
    ...STAFF_CARRY_POSE,
  },
  // Same grip as the fire staff, so switching staves changes nothing but the
  // staff.
  water_staff: {
    forward_tilt_radians: 0.2,
    ...STAFF_CARRY_POSE,
  },
  wind_staff: {
    forward_tilt_radians: 0.2,
    ...STAFF_CARRY_POSE,
  },
  earth_staff: {
    forward_tilt_radians: 0.2,
    ...STAFF_CARRY_POSE,
  },
  healing_staff: {
    forward_tilt_radians: 0.2,
    ...STAFF_CARRY_POSE,
  },
  // Held by the grip at the middle of the bow, leaning a little forward,
  // string toward the character, arrows' way forward
  hunting_bow: {
    forward_tilt_radians: BOW_FORWARD_TILT_RADIANS,
    ...BOW_CARRY_POSE,
  },
  longbow: {
    forward_tilt_radians: BOW_FORWARD_TILT_RADIANS,
    ...BOW_CARRY_POSE,
  },
  // The wands, held like short staves, and the grimoires, carried before
  // the chest (`magic-item-grips.ts`)
  ...MAGIC_ITEM_GRIPS,
  // Held up and out in front like a staff, leaning ahead a little more, so
  // the flame lights the way and stays clear of the face
  torch: {
    forward_tilt_radians: 0.35,
    ...STAFF_CARRY_POSE,
  },
  // The flasks, held upright
  ...Object.fromEntries(FLASK_ITEM_TYPE_IDS.map((item_type_id) => [item_type_id, FLASK_GRIP])),
  // Held out in front like a staff but leaning well forward, the way an
  // angler holds a rod out over the water
  fishing_rod: {
    forward_tilt_radians: FISHING_ROD_FORWARD_TILT_RADIANS,
    ...STAFF_CARRY_POSE,
  },
};

/** How an item of this type is held. */
export function getHeldItemGrip(item_type_id: ItemTypeId): HeldItemGrip {
  return HELD_ITEM_GRIPS[item_type_id] ?? DEFAULT_HELD_ITEM_GRIP;
}

/** The forward tilt (in radians) an item of this type rests at. */
export function getHeldItemForwardTiltRadians(
  item_type_id: ItemTypeId,
): number {
  return getHeldItemGrip(item_type_id).forward_tilt_radians;
}
