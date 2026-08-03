import { describe, expect, test } from "bun:test";
import {
  DefaultCharacterAppearance,
  validEyeTypes,
  validHairTypes,
  type PlayerAppearanceDefinition,
} from "@lorahworld/common/player";
import {
  buildCharacterHeadshotPixels,
  DEFAULT_HEADSHOT_PIXEL_SIZE,
  type CharacterHeadshotPixels,
} from "./buildCharacterHeadshotPixels";
import { resolveHeadshotAppearance } from "./resolveHeadshotAppearance";

const SIZE = DEFAULT_HEADSHOT_PIXEL_SIZE;

function appearance(
  overrides: Partial<PlayerAppearanceDefinition> = {},
): PlayerAppearanceDefinition {
  return { ...DefaultCharacterAppearance, ...overrides };
}

function pixelAt(
  headshot: CharacterHeadshotPixels,
  /** Fractions of the image's width/height, from its top-left corner. */
  xFraction: number,
  yFraction: number,
): string | null {
  const column: number = Math.floor(xFraction * headshot.size);
  const row: number = Math.floor(yFraction * headshot.size);
  return headshot.pixels[row * headshot.size + column] ?? null;
}

function colorCounts(
  headshot: CharacterHeadshotPixels,
): Map<string | null, number> {
  const counts = new Map<string | null, number>();
  for (const pixel of headshot.pixels) {
    counts.set(pixel, (counts.get(pixel) ?? 0) + 1);
  }
  return counts;
}

describe("buildCharacterHeadshotPixels", () => {
  test("produces a square grid of exactly size * size pixels", () => {
    const headshot = buildCharacterHeadshotPixels(appearance());
    expect(headshot.size).toBe(SIZE);
    expect(headshot.pixels).toHaveLength(SIZE * SIZE);
  });

  test("honours a requested size", () => {
    const headshot = buildCharacterHeadshotPixels(appearance(), 16);
    expect(headshot.size).toBe(16);
    expect(headshot.pixels).toHaveLength(16 * 16);
  });

  test("rejects a size that is not a positive whole number of pixels", () => {
    expect(() => buildCharacterHeadshotPixels(appearance(), 0)).toThrow(
      RangeError,
    );
    expect(() => buildCharacterHeadshotPixels(appearance(), 12.5)).toThrow(
      RangeError,
    );
  });

  test("is deterministic for the same appearance", () => {
    const first = buildCharacterHeadshotPixels(appearance());
    const second = buildCharacterHeadshotPixels(appearance());
    expect(second.pixels).toEqual(first.pixels);
  });

  test("leaves the top corners transparent so it sits on any background", () => {
    const headshot = buildCharacterHeadshotPixels(appearance());
    expect(pixelAt(headshot, 0.02, 0.02)).toBeNull();
    expect(pixelAt(headshot, 0.97, 0.02)).toBeNull();
  });

  test("draws skin on the cheeks, hair above the hairline and the shirt below", () => {
    const headshot = buildCharacterHeadshotPixels(
      appearance({
        skinColor: "#fdbcb4",
        hairColor: "#8b4513",
        shirtColor: "#ef4444",
      }),
    );
    // Cheek: inside the head, below the eyes and beside the mouth.
    expect(pixelAt(headshot, 0.34, 0.5)).toBe("#fdbcb4");
    // Crown of the head, well above the hairline.
    expect(pixelAt(headshot, 0.5, 0.18)).toBe("#8b4513");
    // Chest, below the shoulders.
    expect(pixelAt(headshot, 0.5, 0.95)).toBe("#ef4444");
  });

  test("draws both eyes in the eye colour with black pupils", () => {
    const headshot = buildCharacterHeadshotPixels(
      appearance({ eyeColor: "#3b82f6", eyeSize: 2 }),
    );
    const counts = colorCounts(headshot);
    expect(counts.get("#3b82f6") ?? 0).toBeGreaterThan(0);
    expect(counts.get("#000000") ?? 0).toBeGreaterThan(0);

    // The face is symmetric, so both eyes land on the same row.
    const eyeRow: number = headshot.pixels.findIndex(
      (pixel: string | null): boolean => pixel === "#3b82f6",
    );
    const row: number = Math.floor(eyeRow / headshot.size);
    const inRow: number = headshot.pixels
      .slice(row * headshot.size, (row + 1) * headshot.size)
      .filter((pixel: string | null): boolean => pixel === "#3b82f6").length;
    expect(inRow).toBeGreaterThanOrEqual(2);
  });

  test("a bald character shows no hair colour at all", () => {
    const headshot = buildCharacterHeadshotPixels(
      appearance({ hairStyle: "bald", hairColor: "#8b4513" }),
    );
    expect(colorCounts(headshot).get("#8b4513") ?? 0).toBe(0);
  });

  test("every hair style renders, and each one differs from the others", () => {
    const rendered = new Map<string, string>();
    for (const hairStyle of validHairTypes) {
      const headshot = buildCharacterHeadshotPixels(appearance({ hairStyle }));
      rendered.set(hairStyle, JSON.stringify(headshot.pixels));
    }
    expect(new Set(rendered.values()).size).toBe(validHairTypes.length);
  });

  test("every eye type renders, and each one differs from the others", () => {
    const rendered = new Set<string>();
    for (const eyeType of validEyeTypes) {
      const headshot = buildCharacterHeadshotPixels(
        // Oversized eyes so the shapes differ at this pixel count.
        appearance({ eyeType, eyeSize: 2 }),
      );
      rendered.add(JSON.stringify(headshot.pixels));
    }
    expect(rendered.size).toBe(validEyeTypes.length);
  });

  test("long hair covers more of the image than short hair", () => {
    const short = colorCounts(
      buildCharacterHeadshotPixels(appearance({ hairStyle: "short" })),
    ).get(DefaultCharacterAppearance.hairColor);
    const long = colorCounts(
      buildCharacterHeadshotPixels(appearance({ hairStyle: "long" })),
    ).get(DefaultCharacterAppearance.hairColor);
    expect(long ?? 0).toBeGreaterThan(short ?? 0);
  });

  test("a bigger head scale covers more of the image with skin", () => {
    const skinFor = (headScale: number): number =>
      colorCounts(
        buildCharacterHeadshotPixels(
          appearance({ headScale, hairStyle: "bald" }),
        ),
      ).get(DefaultCharacterAppearance.skinColor) ?? 0;
    expect(skinFor(1.3)).toBeGreaterThan(skinFor(0.7));
  });

  test("glasses add frames the same character does not have without them", () => {
    const without = buildCharacterHeadshotPixels(
      appearance({ hasGlasses: false }),
    );
    const with_ = buildCharacterHeadshotPixels(appearance({ hasGlasses: true }));
    expect(colorCounts(without).get("#2b2b32") ?? 0).toBe(0);
    expect(colorCounts(with_).get("#2b2b32") ?? 0).toBeGreaterThan(0);
  });

  test("falls back to the default appearance for unknown or malformed fields", () => {
    const fallback = buildCharacterHeadshotPixels(appearance());
    const garbage = buildCharacterHeadshotPixels({
      ...appearance(),
      // Values a malicious or out-of-date peer could put on the wire.
      hairStyle: "mohawk" as PlayerAppearanceDefinition["hairStyle"],
      eyeType: "cross" as PlayerAppearanceDefinition["eyeType"],
      skinColor: "not-a-color",
      shirtColor: "#12",
    });
    expect(garbage.pixels).toEqual(fallback.pixels);
  });

  test("expands three digit hex colours to their six digit form", () => {
    const short = buildCharacterHeadshotPixels(
      appearance({ shirtColor: "#0f0" }),
    );
    const long = buildCharacterHeadshotPixels(
      appearance({ shirtColor: "#00ff00" }),
    );
    expect(short.pixels).toEqual(long.pixels);
    expect(colorCounts(short).get("#00ff00") ?? 0).toBeGreaterThan(0);
  });

  test("ignores appearance fields that a headshot cannot show", () => {
    const blue = buildCharacterHeadshotPixels(
      appearance({ pantsColor: "#0000ff", shoeColor: "#0000ff" }),
    );
    const red = buildCharacterHeadshotPixels(
      appearance({ pantsColor: "#ff0000", shoeColor: "#ff0000" }),
    );
    expect(blue.pixels).toEqual(red.pixels);
  });
});

describe("resolveHeadshotAppearance", () => {
  test("clamps scales into the range the portrait can lay out", () => {
    const resolved = resolveHeadshotAppearance(
      appearance({ headScale: 40, bodyScale: 0, eyeSize: 2 }),
    );
    expect(resolved.headScale).toBeLessThanOrEqual(1.35);
    expect(resolved.bodyScale).toBeGreaterThanOrEqual(0.6);
    expect(resolved.eyeSize).toBe(2);
  });

  test("serializes to a stable cache key regardless of input key order", () => {
    const a = resolveHeadshotAppearance({
      version: 1,
      skinColor: "#aabbcc",
      hairStyle: "curly",
    });
    const b = resolveHeadshotAppearance({
      version: 1,
      hairStyle: "curly",
      skinColor: "#aabbcc",
    });
    expect(JSON.stringify(a)).toBe(JSON.stringify(b));
  });
});
