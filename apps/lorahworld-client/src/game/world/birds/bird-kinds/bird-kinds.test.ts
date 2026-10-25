import { describe, expect, it } from "bun:test";
import { TERRAIN_TYPES } from "@lorahworld/common/Terrain";
import {
  BIRD_KIND_IDS,
  getBirdKindDefinition,
  listBirdKindDefinitions,
  pickBirdKind,
  type BirdGround,
} from "./index";

const GROUNDS: readonly BirdGround[] = [...TERRAIN_TYPES, "water"];

describe("bird kinds", () => {
  it("registers every id, each with sane proportions and flight", () => {
    expect(listBirdKindDefinitions().map((kind) => kind.id)).toEqual([...BIRD_KIND_IDS]);
    for (const kind of listBirdKindDefinitions()) {
      expect(getBirdKindDefinition(kind.id)).toBe(kind);
      const { look, flight, flock_size } = kind;
      expect(look.wingspan).toBeGreaterThan(look.body_length);
      expect(look.wing_chord).toBeLessThan(look.wingspan / 2);
      expect(flight.glide_share).toBeGreaterThanOrEqual(0);
      expect(flight.glide_share).toBeLessThan(1);
      expect(flight.cruise_height[0]).toBeGreaterThan(0);
      expect(flight.cruise_height[1]).toBeGreaterThanOrEqual(flight.cruise_height[0]);
      expect(flock_size[0]).toBeGreaterThanOrEqual(1);
      expect(flock_size[1]).toBeLessThanOrEqual(15);
      for (const color of [look.body, look.belly, look.head, look.beak, look.wing, look.wing_tip, look.tail]) {
        expect(color).toMatch(/^#[0-9a-f]{6}$/i);
      }
    }
  });

  it("gulls over the sea and shore, crows over the dead forest's dirt, songbirds over the meadows", () => {
    const day = { activity: "day", near_water: false } as const;
    expect(pickBirdKind("water", 0.5, day)?.id).toBe("gull");
    expect(pickBirdKind("SAND", 0.5, { ...day, near_water: true })?.id).toBe("gull");
    // No gulls over a desert far from water
    expect(pickBirdKind("SAND", 0.5, day)).toBeNull();
    expect(pickBirdKind("DIRT", 0.1, day)?.id).toBe("crow");
    const meadow = new Set<string>();
    for (let roll = 0; roll < 1; roll += 0.05) {
      meadow.add(pickBirdKind("GRASS", roll, day)!.id);
    }
    expect([...meadow].sort()).toEqual(["songbird", "swallow"]);
    expect(pickBirdKind("AUTUMN_GRASS", 0.9, day)?.id).toBe("songbird");
    expect(pickBirdKind(null, 0.5, day)).toBeNull();
  });

  it("only bats come out at night, and only the perching kinds land", () => {
    for (const ground of GROUNDS) {
      for (let roll = 0; roll < 1; roll += 0.1) {
        const night = pickBirdKind(ground, roll, { activity: "night", near_water: true });
        if (night) {
          expect(night.id).toBe("bat");
        }
        const perched = pickBirdKind(ground, roll, { activity: "day", near_water: true, perching: true });
        if (perched) {
          expect(perched.perches).toBe(true);
        }
      }
    }
    expect(pickBirdKind("GRASS", 0.99, { activity: "day", near_water: false, perching: true })?.id).toBe(
      "songbird",
    );
  });

  it("the same ground and roll always pick the same kind", () => {
    const choice = { activity: "day", near_water: true } as const;
    for (const ground of GROUNDS) {
      expect(pickBirdKind(ground, 0.37, choice)).toBe(pickBirdKind(ground, 0.37, choice));
    }
  });
});
