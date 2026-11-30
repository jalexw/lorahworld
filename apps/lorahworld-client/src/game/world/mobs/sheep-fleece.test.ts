import { describe, expect, test } from "bun:test";
import { Box3, Color } from "three";
import { getMobTypeDefinition } from "@lorahworld/common/Combat";
import {
  SHEEP_FLEECE_CENTER_Y,
  SHEEP_SHORN_COAT_CENTER_Y,
  createSheepFleeceGeometry,
  createSheepShornCoatGeometry,
  getSheepFleeceGeometry,
  getSheepShornCoatGeometry,
  listSheepFleecePuffs,
  listSheepShornStubble,
  sheepShornTailTuftPosition,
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

  test("shorn, it is a much slimmer barrel cropped to a stubble, a pompom left on its rump", () => {
    const fleece = new Box3().setFromBufferAttribute(
      createSheepFleeceGeometry(SHEEP_PALETTES.white).getAttribute("position") as never,
    );
    const shorn = new Box3().setFromBufferAttribute(
      createSheepShornCoatGeometry(SHEEP_PALETTES.white).getAttribute("position") as never,
    );
    expect(shorn.max.x).toBeCloseTo(-shorn.min.x, 6);
    // Visibly thinner, lower on its back and shorter
    expect(shorn.max.x - shorn.min.x).toBeLessThan((fleece.max.x - fleece.min.x) * 0.8);
    expect(shorn.max.y).toBeLessThan(fleece.max.y - 0.08);
    expect(shorn.max.z - shorn.min.z).toBeLessThan(fleece.max.z - fleece.min.z);
    // Still clear of the ground, the legs showing beneath
    expect(shorn.min.y).toBeGreaterThan(0.3);
    // The tuft the shears missed sits at the very back
    expect(sheepShornTailTuftPosition()[2]).toBeLessThan(0);
    expect(shorn.min.z).toBeLessThanOrEqual(sheepShornTailTuftPosition()[2]);
  });

  test("the stubble is small, tight and mirror-symmetric", () => {
    const bumps = listSheepShornStubble();
    expect(bumps.length).toBeGreaterThan(40);
    const positions = new Set(bumps.map((bump) => key(...bump.position)));
    for (const bump of bumps) {
      const [x, y, z] = bump.position;
      expect(positions.has(key(-x, y, z))).toBeTrue();
      expect(bump.radius).toBeLessThan(0.05);
    }
    for (const bump of bumps.filter((b) => b.shaded)) {
      expect(bump.position[1]).toBeLessThan(SHEEP_SHORN_COAT_CENTER_Y);
    }
    // Every puff of the fleece is far bigger than the stubble
    for (const puff of listSheepFleecePuffs()) {
      expect(puff.radius).toBeGreaterThan(bumps[0]!.radius * 3);
    }
  });

  test("a shorn coat wears its fleece's colours, and is shared per palette apart from the fleece", () => {
    const palette = SHEEP_PALETTES.black;
    const colors = createSheepShornCoatGeometry(palette).getAttribute("color");
    const seen = new Set<string>();
    for (let i = 0; i < colors.count; i++) {
      seen.add(new Color(colors.getX(i), colors.getY(i), colors.getZ(i)).getHexString());
    }
    expect([...seen].sort()).toEqual(
      [new Color(palette.wool).getHexString(), new Color(palette.woolShade).getHexString()].sort(),
    );
    expect(getSheepShornCoatGeometry(palette)).toBe(getSheepShornCoatGeometry(palette));
    expect(getSheepShornCoatGeometry(palette)).not.toBe(getSheepFleeceGeometry(palette));
  });
});
