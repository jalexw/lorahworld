import { describe, expect, test } from "bun:test";
import { fabricPatternIds, listWearableItemTypes } from "@lorahworld/common/Equipment";
import { createTorsoRings, createTorsoShapeInput } from "@/game/character/CharacterModel/body/torso-profile";
import { createTorsoSectionGeometry } from "@/game/character/CharacterModel/body/torso-geometry";
import { PlayerModelShape } from "@lorahworld/common/player";
import {
  FABRIC_TILE_SIZE,
  fabricIconRole,
  fabricTexelRole,
  renderFabricPatternTile,
  type IFabricColors,
} from "./fabric-pattern-tiles";
import { FABRIC_TILE_SPAN, getWornFabric, hexToRgb, resolveFabricColors } from "./fabric";
import { getFabricPatternTexture } from "./fabric-texture";

const COLORS: IFabricColors = { ground: [200, 30, 40], accent: [250, 250, 250], detail: [20, 160, 60] };

describe("fabric prints", () => {
  test.each([...fabricPatternIds])("%s: an opaque tile with its motif on the cloth", (pattern) => {
    const tile = renderFabricPatternTile(pattern, COLORS);
    expect(tile.width).toBe(FABRIC_TILE_SIZE);
    expect(tile.height).toBe(FABRIC_TILE_SIZE);
    const colors = new Set<string>();
    for (let i = 0; i < tile.data.length; i += 4) {
      expect(tile.data[i + 3]).toBe(255);
      colors.add(`${tile.data[i]},${tile.data[i + 1]},${tile.data[i + 2]}`);
    }
    expect(colors.size).toBeGreaterThanOrEqual(2);
    expect(colors.has("200,30,40")).toBeTrue(); // the cloth shows between the motifs
    // ...and its icon print shows the motif too
    let motif = 0;
    for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) if (fabricIconRole(pattern, x, y) !== ".") motif++;
    expect(motif).toBeGreaterThan(8);
  });

  test("a print repeats seamlessly: its roles wrap at the tile's edge", () => {
    for (const pattern of fabricPatternIds) {
      for (let i = 0; i < FABRIC_TILE_SIZE; i++) {
        expect(fabricTexelRole(pattern, i, -1)).toBe(fabricTexelRole(pattern, i, FABRIC_TILE_SIZE - 1));
        expect(fabricTexelRole(pattern, FABRIC_TILE_SIZE, i)).toBe(fabricTexelRole(pattern, 0, i));
      }
    }
  });

  test("the prints differ from one another", () => {
    const signatures = fabricPatternIds.map((pattern) =>
      Array.from({ length: FABRIC_TILE_SIZE * FABRIC_TILE_SIZE }, (_, i) =>
        fabricTexelRole(pattern, i % FABRIC_TILE_SIZE, Math.floor(i / FABRIC_TILE_SIZE)),
      ).join(""),
    );
    expect(new Set(signatures).size).toBe(fabricPatternIds.length);
  });

  test("a printed piece's colours: its print over its cloth, a detail colour falling back to the motif's lighter shade", () => {
    expect(hexToRgb("#ff8000")).toEqual([255, 128, 0]);
    const colors = resolveFabricColors("#000000", { pattern_id: "hearts", accent_color: "#ff0000" });
    expect(colors.ground).toEqual([0, 0, 0]);
    expect(colors.detail).toEqual([255, 127.5, 127.5]);
    const skirt = listWearableItemTypes("legs").find((item) => item.wearable?.pattern)!;
    expect(getWornFabric({ item_type_id: skirt.item_type_id }).pattern).toBe(skirt.wearable!.pattern!);
  });

  test("a print's texture is built once per print and colour", () => {
    const pattern = { pattern_id: "gingham", accent_color: "#ffffff" } as const;
    expect(getFabricPatternTexture("#ff0000", pattern)).toBe(getFabricPatternTexture("#ff0000", pattern));
    expect(getFabricPatternTexture("#00ff00", pattern)).not.toBe(getFabricPatternTexture("#ff0000", pattern));
  });
});

describe("cloth's texture coordinates", () => {
  test("run round the body by arc length from the front, and up it by height, in tiles", () => {
    const shape = new PlayerModelShape({ rigStyle: "classic", bodyType: "female" });
    const rings = createTorsoRings(createTorsoShapeInput(shape, "female"));
    const geometry = createTorsoSectionGeometry(rings, 0.2, 0.5, { rows: 4 });
    const uv = geometry.getAttribute("uv");
    const position = geometry.getAttribute("position");
    const columns = 29;
    // The front of every row is a quarter tile across, so a motif's column runs down the middle
    for (let row = 0; row <= 4; row++) {
      const front = row * columns + 14;
      expect(position.getX(front)).toBeCloseTo(0, 6);
      expect(position.getZ(front)).toBeGreaterThan(0);
      expect(uv.getX(front)).toBeCloseTo(0.25, 6);
      expect(uv.getY(front)).toBeCloseTo(position.getY(front) / FABRIC_TILE_SPAN, 5);
    }
    // ...increasing steadily round to the seam at the back
    for (let column = 1; column < columns; column++) {
      expect(uv.getX(column)).toBeGreaterThan(uv.getX(column - 1));
    }
  });
});
