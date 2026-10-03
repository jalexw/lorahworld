import { describe, expect, test } from "bun:test";
import { Box3, Color } from "three";
import { getMobTypeDefinition } from "@lorahworld/common/Combat";
import {
  SHEEP_FLEECE_CENTER_Y,
  createSheepFleeceGeometry,
  getSheepFleeceGeometry,
  listSheepFleecePuffs,
} from "./sheep-fleece";
import { SHEEP_PALETTES } from "./animal-palettes";

const key = (x: number, y: number, z: number): string =>
  [x, y, z].map((value) => value.toFixed(6)).join(",");

describe("sheep fleece", () => {
  test("its puffs are mirror-symmetric about the spine", () => {
    const puffs = listSheepFleecePuffs();
    expect(puffs.length).toBeGreaterThan(15);
    const positions = new Set(puffs.map((puff) => key(...puff.position)));
    for (const puff of puffs) {
      const [x, y, z] = puff.position;
      expect(positions.has(key(-x, y, z))).toBeTrue();
    }
    // The deeper shade is only ever low on the flanks
    for (const puff of puffs.filter((p) => p.shaded)) {
      expect(puff.position[1]).toBeLessThan(SHEEP_FLEECE_CENTER_Y);
    }
    expect(puffs.some((puff) => puff.shaded)).toBeTrue();
  });

  test("is a woolly barrel standing clear of the ground, inside the sheep's hitbox", () => {
    const geometry = createSheepFleeceGeometry(SHEEP_PALETTES.white);
    const box = new Box3().setFromBufferAttribute(geometry.getAttribute("position") as never);
    expect(box.max.x).toBeCloseTo(-box.min.x, 6);
    // Longer than it is wide, with room beneath it for the legs
    expect(box.max.z - box.min.z).toBeGreaterThan(box.max.x - box.min.x);
    expect(box.min.y).toBeGreaterThan(0.25);
    // The hitbox sphere takes in the whole fleece but for a sliver
    const sheep = getMobTypeDefinition("sheep");
    expect(box.max.y).toBeLessThan(sheep.hitbox_center_height + sheep.hit_radius);
    expect(box.max.x).toBeLessThan(sheep.hit_radius);
  });

  test("wears both of its palette's wool colours, and is shared per palette", () => {
    const palette = SHEEP_PALETTES.brown;
    const geometry = createSheepFleeceGeometry(palette);
    const colors = geometry.getAttribute("color");
    const seen = new Set<string>();
    for (let i = 0; i < colors.count; i++) {
      seen.add(new Color(colors.getX(i), colors.getY(i), colors.getZ(i)).getHexString());
    }
    expect([...seen].sort()).toEqual(
      [new Color(palette.wool).getHexString(), new Color(palette.woolShade).getHexString()].sort(),
    );
    expect(getSheepFleeceGeometry(palette)).toBe(getSheepFleeceGeometry(palette));
    expect(getSheepFleeceGeometry(palette)).not.toBe(getSheepFleeceGeometry(SHEEP_PALETTES.black));
  });
});
