import { describe, expect, test } from "bun:test";
import {
  fitWorldSpan,
  mapPixelsPerWorldUnit,
  overheadRasterDestinationRect,
  playerMarkerRotationDegrees,
  worldToMapPixel,
  type OverheadMapViewport,
} from "./map-view";

const view: OverheadMapViewport = {
  center_x: 10,
  center_z: -20,
  world_span: 100,
  width_px: 200,
  height_px: 100,
};

describe("worldToMapPixel", () => {
  test("scales by the span across the width", () => {
    expect(mapPixelsPerWorldUnit(view)).toBe(2);
  });

  test("the player sits at the canvas centre", () => {
    expect(worldToMapPixel(view, 10, -20)).toEqual([100, 50]);
  });

  test("east is right and north (-z) is up", () => {
    expect(worldToMapPixel(view, 15, -20)).toEqual([110, 50]);
    expect(worldToMapPixel(view, 10, -25)).toEqual([100, 40]);
  });
});

describe("overheadRasterDestinationRect", () => {
  test("places the raster by its world origin and scales by its resolution", () => {
    expect(
      overheadRasterDestinationRect(
        {
          origin_x: 0,
          origin_z: -40,
          width: 60,
          height: 40,
          pixels_per_world_unit: 2,
        },
        view,
      ),
    ).toEqual({ x: 80, y: 10, width: 60, height: 40 });
  });
});

describe("fitWorldSpan", () => {
  test("a square footprint on a landscape canvas is limited by its height", () => {
    // 100 units tall on a 2:1 canvas needs 200 units across, plus the margin
    expect(fitWorldSpan(100, 100, 200, 100, 0.1)).toBeCloseTo(220);
  });

  test("a wide footprint is limited by its width", () => {
    expect(fitWorldSpan(300, 50, 200, 100, 0)).toBe(300);
  });

  test("never collapses to zero", () => {
    expect(fitWorldSpan(0, 0, 200, 100, 0)).toBe(1);
  });
});

describe("playerMarkerRotationDegrees", () => {
  test("the initial heading (north, yaw PI) points up", () => {
    expect(playerMarkerRotationDegrees(Math.PI)).toBeCloseTo(0);
  });

  test("facing east turns the marker a quarter turn clockwise", () => {
    expect(playerMarkerRotationDegrees(Math.PI / 2)).toBeCloseTo(90);
  });

  test("facing west turns it a quarter turn anticlockwise", () => {
    expect(playerMarkerRotationDegrees(-Math.PI / 2)).toBeCloseTo(-90);
  });

  test("facing south (yaw 0) points down", () => {
    expect(Math.abs(playerMarkerRotationDegrees(0))).toBeCloseTo(180);
  });
});
