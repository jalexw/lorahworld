import { describe, expect, test } from "bun:test";
import { BLOCK_MATERIALS } from "@lorahworld/common/Blocks";
import { TERRAIN_TYPES } from "@lorahworld/common/Terrain";
import { getSoundEffectDefinition } from "../sound-effects";
import type { SoundEffectDefinition } from "../SoundEffectDefinition";
import { sequenceRandom } from "../live-audio-test-helpers";
import { createFootstepGround, resolveFootstepSurface } from "./footstep-ground";
import { footstepRecipe, landingRecipe } from "./footstep-recipes";
import {
  BLOCK_FOOTSTEP_SURFACES,
  FOOTSTEP_SURFACE_SOUNDS,
  TERRAIN_FOOTSTEP_SURFACES,
  type FootstepSurface,
} from "./footstep-surfaces";

const SURFACES = Object.keys(FOOTSTEP_SURFACE_SOUNDS) as FootstepSurface[];

function totalPeak(definition: SoundEffectDefinition): number {
  return definition.layers.reduce((total, layer) => total + layer.peak_gain, 0);
}

describe("footstep surfaces", () => {
  test("every terrain type and block material sounds as some surface", () => {
    for (const terrain of TERRAIN_TYPES) {
      expect(SURFACES).toContain(TERRAIN_FOOTSTEP_SURFACES[terrain]);
    }
    for (const material of BLOCK_MATERIALS) {
      expect(SURFACES).toContain(BLOCK_FOOTSTEP_SURFACES[material]);
    }
  });

  test("snow crunches, gravel grinds, wood knocks hollow", () => {
    expect(TERRAIN_FOOTSTEP_SURFACES.SNOW).toBe("snow");
    expect(TERRAIN_FOOTSTEP_SURFACES.GRAVEL).toBe("gravel");
    expect(TERRAIN_FOOTSTEP_SURFACES.COBBLESTONE).toBe("stone");
    expect(BLOCK_FOOTSTEP_SURFACES.wood).toBe("wood");
    expect(FOOTSTEP_SURFACE_SOUNDS.snow.grains).toBeDefined();
    expect(FOOTSTEP_SURFACE_SOUNDS.gravel.grains).toBeDefined();
  });
});

describe("resolveFootstepSurface", () => {
  const on = (overrides: Partial<ReturnType<typeof createFootstepGround>>) =>
    resolveFootstepSurface({ ...createFootstepGround(), ...overrides });

  test("the terrain's material underfoot", () => {
    expect(on({ terrain: "SAND" })).toBe("sand");
    expect(on({ terrain: null })).toBe("dirt");
  });

  test("a block's material when standing on blocks", () => {
    expect(on({ terrain: "GRASS", block_material: "wood" })).toBe("wood");
    expect(on({ terrain: "GRASS", block_material: "stone", water_level: 0, feet_y: 1 })).toBe("stone");
  });

  // Wading already sloshes (the water effects play `wade`): no double sound
  test("feet under the water make no step of their own", () => {
    expect(on({ terrain: "SAND", water_level: 1, feet_y: 0.6 })).toBeNull();
    expect(on({ block_material: "stone", water_level: 1, feet_y: 0.5 })).toBeNull();
  });

  test("feet right on the surface (walking on water) slap it", () => {
    expect(on({ terrain: "OCEAN", water_level: 1, feet_y: 1 })).toBe("water");
    expect(on({ terrain: "SAND", water_level: 1, feet_y: 2 })).toBe("sand");
  });
});

describe("footstep recipes", () => {
  for (const surface of SURFACES) {
    test(`${surface}: well formed, and quieter than wading's slosh even at a sprint`, () => {
      const wade: number = totalPeak(getSoundEffectDefinition("wade"));
      for (let i = 0; i < 20; i++) {
        const step = footstepRecipe(surface, 1, sequenceRandom([((i * 37) % 100) / 100, 0.99, 0.5, 0.01]));
        expect(totalPeak(step)).toBeLessThanOrEqual(wade + 1e-9);
        for (const layer of step.layers) {
          expect(layer.attack_seconds).toBeLessThan(layer.duration_seconds);
          const sweep = layer.kind === "tone" ? layer.frequency : layer.filter_frequency;
          expect(sweep.start_hz).toBeGreaterThan(0);
          expect(sweep.end_hz).toBeGreaterThan(0);
        }
      }
    });
  }

  test("no two steps alike", () => {
    let seed = 3;
    const random = (): number => {
      seed = (seed * 16807) % 2147483647;
      return seed / 2147483647;
    };
    const a = footstepRecipe("grass", 1, random);
    const b = footstepRecipe("grass", 1, random);
    expect(a).not.toEqual(b);
  });

  test("a softer stride is quieter", () => {
    expect(totalPeak(footstepRecipe("stone", 0.4, sequenceRandom([0.5])))).toBeLessThan(
      totalPeak(footstepRecipe("stone", 1, sequenceRandom([0.5]))),
    );
  });

  test("a landing thuds over the step, harder falls louder, still under the combat sounds", () => {
    const soft = landingRecipe("grass", 0, sequenceRandom([0.5]));
    const hard = landingRecipe("grass", 1, sequenceRandom([0.5]));
    expect(totalPeak(hard)).toBeGreaterThan(totalPeak(soft));
    expect(totalPeak(soft)).toBeGreaterThan(totalPeak(footstepRecipe("grass", 1, sequenceRandom([0.5]))));
    expect(totalPeak(hard)).toBeLessThan(totalPeak(getSoundEffectDefinition("take_damage")));
  });
});
