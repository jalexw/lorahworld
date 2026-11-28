// spatial-navigation.ts
//
// Where a press of the D-pad goes in a menu: from the control in focus to
// the nearest one lying that way, preferring those in line with it — down
// a slot grid's column, along a row of tabs, from a slider to the button
// under it. Pure: rectangles in, a choice out, so it is tested without a
// DOM (`menu-focus.ts` measures the elements).

export type MenuDirection = "up" | "down" | "left" | "right";

export const MENU_DIRECTIONS = ["up", "down", "left", "right"] as const satisfies readonly MenuDirection[];

/** A box on screen, in CSS pixels (a DOMRect's edges). */
export interface IRect {
  left: number;
  top: number;
  right: number;
  bottom: number;
}

export interface ISpatialCandidate<T> {
  item: T;
  rect: IRect;
}

/**
 * How much being out of line costs against being far: a control twice as
 * far straight ahead beats one off to the side by as much.
 */
const OFF_AXIS_WEIGHT = 2 as const satisfies number;

/** Breaks ties between controls equally far and in line: the nearest centre wins. */
const CENTRE_WEIGHT = 0.1 as const satisfies number;

/** Centres closer than this along the move do not count as lying that way. */
const AHEAD_EPSILON_PX = 1 as const satisfies number;

function centreX(rect: IRect): number {
  return (rect.left + rect.right) / 2;
}

function centreY(rect: IRect): number {
  return (rect.top + rect.bottom) / 2;
}

/** The gap between two ranges, 0 where they overlap. */
function rangeGap(aStart: number, aEnd: number, bStart: number, bEnd: number): number {
  return Math.max(0, Math.max(aStart, bStart) - Math.min(aEnd, bEnd));
}

/** What moving from `from` to `to` costs, or null when `to` does not lie that way. */
export function spatialMoveCost(from: IRect, to: IRect, direction: MenuDirection): number | null {
  const horizontal: boolean = direction === "left" || direction === "right";
  const ahead: number =
    direction === "right"
      ? centreX(to) - centreX(from)
      : direction === "left"
        ? centreX(from) - centreX(to)
        : direction === "down"
          ? centreY(to) - centreY(from)
          : centreY(from) - centreY(to);
  if (ahead <= AHEAD_EPSILON_PX) {
    return null;
  }
  const edgeGap: number =
    direction === "right"
      ? to.left - from.right
      : direction === "left"
        ? from.left - to.right
        : direction === "down"
          ? to.top - from.bottom
          : from.top - to.bottom;
  const offAxis: number = horizontal
    ? rangeGap(from.top, from.bottom, to.top, to.bottom)
    : rangeGap(from.left, from.right, to.left, to.right);
  const centreOffset: number = horizontal
    ? Math.abs(centreY(to) - centreY(from))
    : Math.abs(centreX(to) - centreX(from));
  return Math.max(0, edgeGap) + OFF_AXIS_WEIGHT * offAxis + CENTRE_WEIGHT * centreOffset;
}

/** Edges closer than this still count as clear of each other (borders, rounding). */
const EDGE_TOLERANCE_PX = 4 as const satisfies number;

/**
 * Whether `to` lies wholly beyond `from`'s edge that way — below its
 * bottom, past its right side — rather than beside it and a little off
 * (a toolbar button a few pixels lower than a tab row is beside it).
 */
export function isWhollyBeyond(from: IRect, to: IRect, direction: MenuDirection): boolean {
  switch (direction) {
    case "down":
      return to.top >= from.bottom - EDGE_TOLERANCE_PX;
    case "up":
      return to.bottom <= from.top + EDGE_TOLERANCE_PX;
    case "right":
      return to.left >= from.right - EDGE_TOLERANCE_PX;
    case "left":
      return to.right <= from.left + EDGE_TOLERANCE_PX;
  }
}

/**
 * How much worse the best control wholly beyond may be than the best one
 * only partly that way before the partly one wins — pressing → on a wide
 * button goes to the field beside its right end, not to the screen's
 * far corner just because only that lies wholly past its edge.
 */
const BEYOND_PREFERENCE_RATIO = 3 as const satisfies number;

/** A cost below this does not shrink the ratio's reach to nothing. */
const BEYOND_PREFERENCE_FLOOR_PX = 24 as const satisfies number;

interface IBestMove<T> {
  item: T | null;
  cost: number;
}

function bestMove<T>(
  from: IRect,
  candidates: ReadonlyArray<ISpatialCandidate<T>>,
  direction: MenuDirection,
): IBestMove<T> {
  let best: IBestMove<T> = { item: null, cost: Number.POSITIVE_INFINITY };
  for (const candidate of candidates) {
    const cost: number | null = spatialMoveCost(from, candidate.rect, direction);
    if (cost !== null && cost < best.cost) {
      best = { item: candidate.item, cost };
    }
  }
  return best;
}

/**
 * The candidate a move from `from` lands on, or null with none lying that
 * way. Those wholly beyond its edge go first (down a form, along a grid —
 * a toolbar button a few pixels lower than a tab row is beside it, not
 * below), unless the best of them is far worse than the best of those
 * whose centre merely lies that way; with none wholly beyond (round
 * layouts like the emote wheel's overlap) those are the choice.
 */
export function pickSpatialNeighbor<T>(
  from: IRect,
  candidates: ReadonlyArray<ISpatialCandidate<T>>,
  direction: MenuDirection,
): T | null {
  const beyond: IBestMove<T> = bestMove(
    from,
    candidates.filter((candidate) => isWhollyBeyond(from, candidate.rect, direction)),
    direction,
  );
  const partly: IBestMove<T> = bestMove(
    from,
    candidates.filter((candidate) => !isWhollyBeyond(from, candidate.rect, direction)),
    direction,
  );
  if (beyond.item === null) {
    return partly.item;
  }
  if (partly.item === null) {
    return beyond.item;
  }
  return beyond.cost <= BEYOND_PREFERENCE_RATIO * Math.max(partly.cost, BEYOND_PREFERENCE_FLOOR_PX)
    ? beyond.item
    : partly.item;
}

/** Rows closer than this read as one line. */
const READING_ROW_PX = 8 as const satisfies number;

/** The candidate a reader meets first — top row, then leftmost — or null. */
export function pickFirstInReadingOrder<T>(candidates: ReadonlyArray<ISpatialCandidate<T>>): T | null {
  let best: ISpatialCandidate<T> | null = null;
  for (const candidate of candidates) {
    if (
      !best ||
      candidate.rect.top < best.rect.top - READING_ROW_PX ||
      (Math.abs(candidate.rect.top - best.rect.top) <= READING_ROW_PX && candidate.rect.left < best.rect.left)
    ) {
      best = candidate;
    }
  }
  return best?.item ?? null;
}
