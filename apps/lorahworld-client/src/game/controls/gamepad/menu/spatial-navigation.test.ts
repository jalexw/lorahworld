import { describe, expect, test } from "bun:test";
import {
  pickFirstInReadingOrder,
  pickSpatialNeighbor,
  spatialMoveCost,
  type IRect,
  type ISpatialCandidate,
} from "./spatial-navigation";

function box(left: number, top: number, width: number = 40, height: number = 40): IRect {
  return { left, top, right: left + width, bottom: top + height };
}

/** A 3×3 grid of 40px slots 4px apart, named by row and column. */
const GRID: ISpatialCandidate<string>[] = [0, 1, 2].flatMap((row) =>
  [0, 1, 2].map((column) => ({ item: `${row}${column}`, rect: box(column * 44, row * 44) })),
);

function fromSlot(name: string): { from: IRect; others: ISpatialCandidate<string>[] } {
  const slot = GRID.find((candidate) => candidate.item === name);
  if (!slot) {
    throw new Error(`no slot ${name}`);
  }
  return { from: slot.rect, others: GRID.filter((candidate) => candidate !== slot) };
}

describe("pickSpatialNeighbor", () => {
  test("moves along a grid's rows and columns", () => {
    const { from, others } = fromSlot("11");
    expect(pickSpatialNeighbor(from, others, "up")).toBe("01");
    expect(pickSpatialNeighbor(from, others, "down")).toBe("21");
    expect(pickSpatialNeighbor(from, others, "left")).toBe("10");
    expect(pickSpatialNeighbor(from, others, "right")).toBe("12");
  });

  test("stops at the edge", () => {
    const { from, others } = fromSlot("02");
    expect(pickSpatialNeighbor(from, others, "right")).toBeNull();
    expect(pickSpatialNeighbor(from, others, "up")).toBeNull();
  });

  test("prefers a control in line over a nearer one off to the side", () => {
    const from = box(0, 0, 100, 30);
    const candidates = [
      { item: "aside", rect: box(160, 40, 100, 30) },
      { item: "below", rect: box(0, 120, 100, 30) },
    ];
    expect(pickSpatialNeighbor(from, candidates, "down")).toBe("below");
  });

  test("a wide control under a row is reached from any slot of it, and goes back to the nearest", () => {
    const button = box(0, 200, 132, 30);
    expect(pickSpatialNeighbor(box(88, 88), [{ item: "button", rect: button }], "down")).toBe("button");
    expect(pickSpatialNeighbor(button, GRID, "up")).toBe("21");
  });

  test("a control a little lower but beside goes after one wholly below", () => {
    // A tab, a toolbar button 20px lower off to its left, and the panel's
    // first control well below
    const tab = box(868, 120, 78, 36);
    const candidates = [
      { item: "toolbar", rect: box(657, 141, 158, 36) },
      { item: "panel", rect: box(860, 330, 400, 36) },
    ];
    expect(pickSpatialNeighbor(tab, candidates, "down")).toBe("panel");
    // ...but with nothing wholly below, the beside one still counts
    expect(pickSpatialNeighbor(tab, candidates.slice(0, 1), "down")).toBe("toolbar");
  });

  test("→ on a wide button goes to the control beside its end, not to a far corner wholly past it", () => {
    // The connect page: a full-width "Advanced settings", the UID field
    // and its Randomize button under it, the exit button fixed at the
    // screen's top right
    const advanced = box(418, 657, 444, 48);
    const candidates = [
      { item: "randomize", rect: box(714, 746, 132, 40) },
      { item: "exit", rect: box(1224, 16, 40, 40) },
    ];
    expect(pickSpatialNeighbor(advanced, candidates, "right")).toBe("randomize");
  });

  test("nothing lies the way of a control's own centre line", () => {
    expect(spatialMoveCost(box(0, 0), box(0, 0), "down")).toBeNull();
    expect(spatialMoveCost(box(0, 0), box(0, 100), "up")).toBeNull();
  });
});

describe("pickFirstInReadingOrder", () => {
  test("the top row's leftmost, a few pixels' drift counting as one row", () => {
    expect(pickFirstInReadingOrder(GRID)).toBe("00");
    expect(
      pickFirstInReadingOrder([
        { item: "right", rect: box(200, 0) },
        { item: "left", rect: box(0, 5) },
        { item: "below", rect: box(0, 60) },
      ]),
    ).toBe("left");
    expect(pickFirstInReadingOrder([])).toBeNull();
  });
});
