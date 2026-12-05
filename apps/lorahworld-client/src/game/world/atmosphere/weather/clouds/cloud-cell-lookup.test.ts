import { describe, expect, test } from "bun:test";
import { CLOUD_FIELD_SIZE, isCloudCell, renderCloudField } from "@/game/world/textures/cloud-cells";
import { isCloudCellClouded } from "./cloud-cell-lookup";
import { CLOUD_CELL_SIZE, CLOUD_FIELD_SPAN } from "./cloud-layer";

const field = renderCloudField();
const STILL = { x: 0, z: 0 };

describe("isCloudCellClouded", () => {
  test("a clear sky clouds nothing and an overcast one everything", () => {
    for (const [x, z] of [[0, 0], [130.5, -77], [-999, 4321]] as const) {
      expect(isCloudCellClouded(field, STILL, 0, x, z)).toBe(false);
      expect(isCloudCellClouded(field, STILL, Number.NaN, x, z)).toBe(false);
      expect(isCloudCellClouded(field, STILL, 1, x, z)).toBe(true);
    }
  });

  test("reads the field's cell under the point: column along x, row along z", () => {
    let clouded = 0;
    for (let row = 0; row < CLOUD_FIELD_SIZE; row += 7) {
      for (let column = 0; column < CLOUD_FIELD_SIZE; column += 5) {
        const x = (column + 0.5) * CLOUD_CELL_SIZE;
        const z = (row + 0.5) * CLOUD_CELL_SIZE;
        const expected = isCloudCell(field, column, row, 0.4);
        expect(isCloudCellClouded(field, STILL, 0.4, x, z)).toBe(expected);
        clouded += expected ? 1 : 0;
      }
    }
    expect(clouded).toBeGreaterThan(0);
  });

  test("covers about the share of the sky asked for", () => {
    let clouded = 0;
    let total = 0;
    for (let x = 3; x < CLOUD_FIELD_SPAN; x += 29) {
      for (let z = 5; z < CLOUD_FIELD_SPAN; z += 31) {
        clouded += isCloudCellClouded(field, STILL, 0.3, x, z) ? 1 : 0;
        total += 1;
      }
    }
    expect(clouded / total).toBeGreaterThan(0.2);
    expect(clouded / total).toBeLessThan(0.4);
  });

  test("the clouds move with the drift, and the field repeats", () => {
    const drift = { x: 40.25, z: -1234.5 };
    for (const [x, z] of [[10, 10], [-300, 512.5], [777, -64]] as const) {
      const still = isCloudCellClouded(field, STILL, 0.5, x, z);
      expect(isCloudCellClouded(field, drift, 0.5, x + drift.x, z + drift.z)).toBe(still);
      expect(isCloudCellClouded(field, STILL, 0.5, x + CLOUD_FIELD_SPAN, z - 3 * CLOUD_FIELD_SPAN)).toBe(still);
    }
  });
});
