// held-item-silhouettes.ts
//
// The carried weapons as a scatter of points in their own space (grip at
// the origin, length up +Y, edge forward +Z — the held-item convention),
// thick enough to stand for the real model: what the animation tests pose
// in the bearer's hand to check the weapon never passes through them
// (`game/character/pose/rig-clearance.ts`). Taken from the models' own
// measurements, so a longer blade or a bigger head is checked as drawn.

import { Vector3 } from "three";
import {
  GRIMOIRE_ITEM_TYPE_IDS,
  WAND_ITEM_TYPE_IDS,
  type ItemTypeId,
} from "@lorahworld/common/Inventory";
import {
  SWORD_BLADE_LENGTH,
  SWORD_GUARD_HALF_SPAN,
  SWORD_GUARD_Y,
  SWORD_POINT_LENGTH,
} from "./sword-dimensions";
import {
  BATTLEAXE_EDGE_REACH,
  BATTLEAXE_HAFT_BELOW_GRIP,
  BATTLEAXE_HAFT_LENGTH,
  BATTLEAXE_HEAD_Y,
  BATTLEAXE_HORN_BOTTOM,
  BATTLEAXE_HORN_TOP,
} from "./battleaxe-geometry";
import { WAND_BELOW_GRIP, WAND_TIP_TOP_Y } from "./wand-dimensions";
import {
  GRIMOIRE_BELOW_GRIP,
  GRIMOIRE_HEIGHT,
  GRIMOIRE_THICKNESS,
  GRIMOIRE_WIDTH,
} from "./grimoire-dimensions";
import {
  TORCH_BELOW_GRIP,
  TORCH_FLAME_RADIUS,
  TORCH_TOP_Y,
  TORCH_WRAP_RADIUS,
} from "./torch-dimensions";

export interface IHeldItemSilhouette {
  /** Points on the item, in its own space. */
  readonly points: readonly Vector3[];
  /** How thick each point stands for. */
  readonly radius: number;
}

/** Points every `step` along the item's length, from `fromY` to `toY`. */
function alongLength(fromY: number, toY: number, step: number = 0.06): Vector3[] {
  const count: number = Math.max(1, Math.ceil((toY - fromY) / step));
  return Array.from({ length: count + 1 }, (_, i) => new Vector3(0, fromY + ((toY - fromY) * i) / count, 0));
}

/** The hand closes round the grip: the length within this of it is the hand's. */
const GRIP_CLEARANCE = 0.14;

/** The length hanging below the hand, past the fist (none for a short butt). */
function belowTheHand(belowGrip: number): Vector3[] {
  return belowGrip > GRIP_CLEARANCE ? alongLength(-belowGrip, -GRIP_CLEARANCE) : [];
}

const SWORD: IHeldItemSilhouette = {
  points: [
    ...alongLength(GRIP_CLEARANCE, SWORD_GUARD_Y + SWORD_BLADE_LENGTH + SWORD_POINT_LENGTH),
    new Vector3(0, SWORD_GUARD_Y, SWORD_GUARD_HALF_SPAN),
    new Vector3(0, SWORD_GUARD_Y, -SWORD_GUARD_HALF_SPAN),
  ],
  radius: 0.045,
};

const BATTLEAXE: IHeldItemSilhouette = {
  points: [
    // The haft above the hand (the butt below it is all inside the fist) up
    // through the head to the spike
    ...belowTheHand(BATTLEAXE_HAFT_BELOW_GRIP),
    ...alongLength(GRIP_CLEARANCE, BATTLEAXE_HAFT_LENGTH - BATTLEAXE_HAFT_BELOW_GRIP + 0.1),
    // The crescent bit: its horns, the middle of its edge and of its body
    new Vector3(0, BATTLEAXE_HEAD_Y + BATTLEAXE_HORN_TOP[1], BATTLEAXE_HORN_TOP[0]),
    new Vector3(0, BATTLEAXE_HEAD_Y + BATTLEAXE_HORN_BOTTOM[1], BATTLEAXE_HORN_BOTTOM[0]),
    new Vector3(0, BATTLEAXE_HEAD_Y, BATTLEAXE_EDGE_REACH),
    new Vector3(0, BATTLEAXE_HEAD_Y + 0.11, 0.2),
    new Vector3(0, BATTLEAXE_HEAD_Y - 0.11, 0.2),
    new Vector3(0, BATTLEAXE_HEAD_Y, 0.15),
    // The back spike's point
    new Vector3(0, BATTLEAXE_HEAD_Y, -0.18),
  ],
  radius: 0.04,
};

/**
 * A plain shaft — a stick, a haft, a staff — as its model draws it: so long
 * in all, so much of it below the grip.
 */
function shaft(length: number, belowGrip: number): IHeldItemSilhouette {
  return {
    points: [...belowTheHand(belowGrip), ...alongLength(GRIP_CLEARANCE, length - belowGrip)],
    radius: 0.045,
  };
}

/** The staves' shafts (`FireStaffModel` and its siblings: 1.1 long, 0.38 below). */
const STAFF = shaft(1.1, 0.38);

/** A wand (`WandModel`): its shaft up to the top of its tip. */
const WAND = shaft(WAND_TIP_TOP_Y + WAND_BELOW_GRIP, WAND_BELOW_GRIP);

/**
 * A grimoire (`GrimoireModel`): a grid over the book's face, each point as
 * thick as the book, from the lower edge in the fist to the top.
 */
const GRIMOIRE: IHeldItemSilhouette = {
  points: [-0.5, 0, 0.5].flatMap((across) =>
    alongLength(-GRIMOIRE_BELOW_GRIP, GRIMOIRE_HEIGHT - GRIMOIRE_BELOW_GRIP, 0.05).map(
      (point) => new Vector3(across * (GRIMOIRE_WIDTH - 0.02), point.y, 0),
    ),
  ),
  radius: GRIMOIRE_THICKNESS / 2 + 0.005,
};

/**
 * The torch (`TorchModel`): its handle up through the wrapping and the
 * flame to the flame's tip, every point as thick as the flame is wide.
 */
const TORCH: IHeldItemSilhouette = {
  points: [...belowTheHand(TORCH_BELOW_GRIP), ...alongLength(GRIP_CLEARANCE, TORCH_TOP_Y)],
  radius: Math.max(TORCH_WRAP_RADIUS, TORCH_FLAME_RADIUS),
};

/**
 * The carried items whose silhouettes the animation tests check: the
 * weapons exactly, the tools, staves and wands as their shafts
 * (`TreeStickModel`, `StoneAxeModel`, `StonePickaxeModel`, `HoeModel`, the staves, `WandModel`),
 * the torch with its flame, and the grimoires as the book held before the
 * chest.
 */
export const HELD_ITEM_SILHOUETTES: Partial<Record<ItemTypeId, IHeldItemSilhouette>> = {
  iron_sword: SWORD,
  iron_battleaxe: BATTLEAXE,
  tree_stick: shaft(0.9, 0.32),
  stone_axe: shaft(0.8, 0.28),
  stone_pickaxe: shaft(0.8, 0.28),
  hoe: shaft(0.95, 0.3),
  fire_staff: STAFF,
  water_staff: STAFF,
  wind_staff: STAFF,
  earth_staff: STAFF,
  healing_staff: STAFF,
  torch: TORCH,
  ...Object.fromEntries(WAND_ITEM_TYPE_IDS.map((id) => [id, WAND])),
  ...Object.fromEntries(GRIMOIRE_ITEM_TYPE_IDS.map((id) => [id, GRIMOIRE])),
};
