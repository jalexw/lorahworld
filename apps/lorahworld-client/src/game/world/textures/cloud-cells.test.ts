import { describe, expect, test } from "bun:test";
import {
  CLOUD_FIELD_SIZE,
  getCloudCellRank,
  isCloudCell,
  renderCloudField,
} from "./cloud-cells";

const field = renderCloudField();

function coveredShare(cover: number): number {
  let covered = 0;
  for (let y = 0; y < CLOUD_FIELD_SIZE; y++) {
    for (let x = 0; x < CLOUD_FIELD_SIZE; x++) {
      if (isCloudCell(field, x, y, cover)) {
        covered += 1;
      }
    }
  }
  return covered / (CLOUD_FIELD_SIZE * CLOUD_FIELD_SIZE);
}

describe("cloud field", () => {
  test("is a square, opaque image one texel per cell", () => {
    expect(field.width).toBe(CLOUD_FIELD_SIZE);
    expect(field.height).toBe(CLOUD_FIELD_SIZE);
    expect(field.data.length).toBe(CLOUD_FIELD_SIZE * CLOUD_FIELD_SIZE * 4);
    for (let i = 3; i < field.data.length; i += 4) {
      expect(field.data[i]).toBe(255);
    }
  });

  test("is deterministic", () => {
    expect(renderCloudField().data).toEqual(field.data);
  });

  test("clouds exactly the share of cells the cover asks for", () => {
    expect(coveredShare(0)).toBe(0);
    expect(coveredShare(0.2)).toBeCloseTo(0.2, 2);
    expect(coveredShare(0.5)).toBeCloseTo(0.5, 2);
    expect(coveredShare(0.75)).toBeCloseTo(0.75, 2);
    expect(coveredShare(1)).toBe(1);
  });

  test("grows clouds outward: every cell clouded at a cover stays clouded above it", () => {
    for (let y = 0; y < CLOUD_FIELD_SIZE; y += 7) {
      for (let x = 0; x < CLOUD_FIELD_SIZE; x += 5) {
        if (isCloudCell(field, x, y, 0.3)) {
          expect(isCloudCell(field, x, y, 0.6)).toBe(true);
        }
      }
    }
  });

  test("gathers clouds into masses rather than scattering single cells", () => {
    // Most clouded cells at a fair-weather cover have a clouded neighbour
    let clouded = 0;
    let withNeighbour = 0;
    for (let y = 0; y < CLOUD_FIELD_SIZE; y++) {
      for (let x = 0; x < CLOUD_FIELD_SIZE; x++) {
        if (!isCloudCell(field, x, y, 0.2)) {
          continue;
        }
        clouded += 1;
        const neighbours = [
          [x + 1, y],
          [x - 1, y],
          [x, y + 1],
          [x, y - 1],
        ] as const;
        if (neighbours.some(([nx, ny]) => isCloudCell(field, nx, ny, 0.2))) {
          withNeighbour += 1;
        }
      }
    }
    expect(withNeighbour / clouded).toBeGreaterThan(0.85);
  });

  test("tiles: a cell beyond the edge is the cell it wraps to", () => {
    expect(getCloudCellRank(field, -1, 0)).toBe(getCloudCellRank(field, CLOUD_FIELD_SIZE - 1, 0));
    expect(getCloudCellRank(field, 3, CLOUD_FIELD_SIZE + 2)).toBe(getCloudCellRank(field, 3, 2));
  });

  test("gives cells varied shades", () => {
    const shades = new Set<number>();
    for (let i = 1; i < 400; i += 4) {
      shades.add(field.data[i]!);
    }
    expect(shades.size).toBeGreaterThan(40);
  });
});
