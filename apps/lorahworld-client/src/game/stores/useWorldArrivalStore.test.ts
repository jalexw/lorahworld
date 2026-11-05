import { beforeEach, describe, expect, test } from "bun:test";
import { PENDING_ARRIVAL_LOOK, SETTLED_ARRIVAL_LOOK } from "@/game/world-arrival/arrival-timeline";
import useWorldArrivalStore, { arrivalLookOf } from "./useWorldArrivalStore";

const store = () => useWorldArrivalStore.getState();

beforeEach(() => {
  store().settle();
});

describe("useWorldArrivalStore", () => {
  test("starts settled: a view without an arrival is the plain game", () => {
    expect(arrivalLookOf(store(), 0)).toEqual(SETTLED_ARRIVAL_LOOK);
    expect(store().hud_revealed).toBe(true);
  });

  test("prepare holds everything at its start until the arrival begins", () => {
    store().prepare(false);
    expect(store().phase).toBe("pending");
    expect(store().hud_revealed).toBe(false);
    expect(arrivalLookOf(store(), 99_999)).toEqual(PENDING_ARRIVAL_LOOK);
  });

  test("begin starts the clock, only from pending", () => {
    store().begin(100);
    expect(store().phase).toBe("settled");
    store().prepare(false);
    store().begin(100);
    expect(store().phase).toBe("arriving");
    expect(store().clock).toEqual({ started_at_ms: 100, rushed_at_ms: null });
    store().begin(5000);
    expect(store().clock?.started_at_ms).toBe(100);
    expect(arrivalLookOf(store(), 100).camera).toBe(0);
  });

  test("the first rush while arriving sticks; later ones and early ones do nothing", () => {
    store().prepare(false);
    store().rush(50);
    expect(store().clock).toBeNull();
    store().begin(100);
    store().rush(400);
    store().rush(900);
    expect(store().clock?.rushed_at_ms).toBe(400);
  });

  test("with reduced motion the pending camera is already down", () => {
    store().prepare(true);
    expect(arrivalLookOf(store(), 0).camera).toBe(1);
    expect(arrivalLookOf(store(), 0).mist).toBe(1);
  });

  test("settle drops the clock and shows the HUD", () => {
    store().prepare(false);
    store().begin(0);
    store().settle();
    expect(store().phase).toBe("settled");
    expect(store().clock).toBeNull();
    expect(store().hud_revealed).toBe(true);
  });

  test("pinned for a screenshot, the arrival holds at that moment until let go", () => {
    store().pin(1);
    expect(store().phase).toBe("arriving");
    expect(store().hud_revealed).toBe(false);
    const held = arrivalLookOf(store(), 1_000_000);
    expect(held.camera).toBeGreaterThan(0);
    expect(held.camera).toBeLessThan(1);
    store().pin(2.4);
    expect(store().hud_revealed).toBe(true);
    store().pin(null);
    expect(store().phase).toBe("settled");
    expect(store().pinned_seconds).toBeNull();
  });
});
