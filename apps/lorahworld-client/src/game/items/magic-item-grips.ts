// magic-item-grips.ts — how the wands and the grimoires are held (see
// `HeldItemGrip`): every wand with one grip and every book with another, so
// swapping wands or books never moves the arm.

import {
  GRIMOIRE_ITEM_TYPE_IDS,
  WAND_ITEM_TYPE_IDS,
  type ItemTypeId,
} from "@lorahworld/common/Inventory";
import type { HeldItemGrip } from "./HeldItemGrip";

/**
 * A wand is held like a short staff in one hand: the arm out in front, the
 * forearm raised, the wand leaning well forward so its tip points up and
 * ahead at whatever it is about to be aimed at. Held steady through the
 * stride like the staves: swung with a sprint's full arm swing, even a
 * wand's tip would come back into a petite bearer's head
 * (`carried-item-clearance.test.ts`).
 */
export const WAND_GRIP: HeldItemGrip = {
  forward_tilt_radians: 0.5,
  shoulder_raise_radians: 0.45,
  elbow_bend_radians: 0.75,
  arm_swing_damping: 0.85,
};

/**
 * A grimoire is carried in front: the forearm raised high so the book
 * stands before the chest, nearly upright, its front cover facing out,
 * held steady through the stride.
 */
export const GRIMOIRE_GRIP: HeldItemGrip = {
  forward_tilt_radians: 0.15,
  shoulder_raise_radians: 0.35,
  elbow_bend_radians: 1.15,
  arm_swing_damping: 0.85,
};

/** The wands' and the grimoires' entries in the grip table. */
export const MAGIC_ITEM_GRIPS: Partial<Record<ItemTypeId, HeldItemGrip>> = {
  ...Object.fromEntries(WAND_ITEM_TYPE_IDS.map((id) => [id, WAND_GRIP])),
  ...Object.fromEntries(GRIMOIRE_ITEM_TYPE_IDS.map((id) => [id, GRIMOIRE_GRIP])),
};
