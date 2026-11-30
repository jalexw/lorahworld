import { describe, expect, test } from "bun:test";
import SOUND_EFFECTS, {
  getSoundEffectDefinition,
  type SoundEffectId,
} from "./sound-effects";
import {
  soundEffectDurationSeconds,
  type SoundEffectFrequencySweep,
} from "./SoundEffectDefinition";

const ALL_SOUND_EFFECT_IDS = Object.keys(SOUND_EFFECTS) as SoundEffectId[];

/**
 * The sounds that repeat as a body moves through the water, and the
 * angler's own small ones (a float's plop, a fish getting away, the reel):
 * quiet ones.
 */
const REPEATING_WATER_SOUNDS: readonly SoundEffectId[] = [
  "wade",
  "swim_stroke",
  "float_plop",
  "fish_escaped",
  "fishing_reel",
];

describe("SOUND_EFFECTS registry", () => {
  test("covers the combat sounds, the strikes, the spell effects, the heal chime, the equip swish, eating, mining, the bow, the level-up chime, farming, crafting and potions, the water, arriving in a world, a whisper arriving, and the shepherd's shearing, dyeing and bed", () => {
    expect([...ALL_SOUND_EFFECT_IDS].sort()).toEqual([
      "axe_cleave",
    "blink_pop",
      "bow_draw",
      "bow_release",
      "brew_potion",
      "buff_shimmer",
      "cast_spell",
    "chain_zap",
      "craft_item",
      "crushing_blow",
      "drink_potion",
      "dye_cloth",
      "earthshaker",
      "eat_food",
      "equip_swap",
      "fish_bite",
      "fish_caught",
      "fish_escaped",
      "fishing_cast",
      "fishing_reel",
      "flame_roar",
      "float_plop",
      "frost_chime",
      "gravity_hum",
      "ground_rumble",
      "harvest",
      "healed",
      "hymn_chord",
      "level_up",
      "melee_attack",
      "mine_block",
      "plant_seed",
      "quest_accepted",
      "quest_complete",
      "reaping_sweep",
      "roots_creak",
      "shear_wool",
      "spawn_point_set",
      "splash",
      "star_shower",
      "sunder",
      "swim_stroke",
      "sword_slash",
      "sword_thrust",
      "take_damage",
      "thunder_crack",
      "till_soil",
      "vortex_swirl",
      "wade",
      "wave_crash",
      "whirlwind",
      "whisper_received",
      "world_arrival",
    ]);
  });

  // Flicking through the hotbar plays the swish on every handoff, so it must
  // sit under the combat sounds rather than compete with them. The wading
  // slosh repeats every few steps through the shallows, and a swimmer's
  // stroke every stroke, so they sit under the swish in turn.
  test("the equip swish is quieter than every combat sound", () => {
    const peakGainOf = (sound_effect_id: SoundEffectId): number =>
      getSoundEffectDefinition(sound_effect_id).layers.reduce(
        (total, layer) => total + layer.peak_gain,
        0,
      );
    const swish = peakGainOf("equip_swap");
    for (const sound_effect_id of ALL_SOUND_EFFECT_IDS) {
      if (!["equip_swap", ...REPEATING_WATER_SOUNDS].includes(sound_effect_id)) {
        expect(swish).toBeLessThan(peakGainOf(sound_effect_id));
      }
    }
    for (const sound_effect_id of REPEATING_WATER_SOUNDS) {
      expect(peakGainOf(sound_effect_id)).toBeLessThan(swish);
    }
  });

  for (const sound_effect_id of ALL_SOUND_EFFECT_IDS) {
    describe(sound_effect_id, () => {
      const definition = getSoundEffectDefinition(sound_effect_id);

      test("has at least one layer", () => {
        expect(definition.layers.length).toBeGreaterThan(0);
      });

      test("every layer's envelope is well-formed", () => {
        for (const layer of definition.layers) {
          expect(layer.delay_seconds ?? 0).toBeGreaterThanOrEqual(0);
          expect(layer.duration_seconds).toBeGreaterThan(0);
          // The attack must fit inside the layer, leaving room to decay
          expect(layer.attack_seconds).toBeGreaterThanOrEqual(0);
          expect(layer.attack_seconds).toBeLessThan(layer.duration_seconds);
          expect(layer.peak_gain).toBeGreaterThan(0);
          expect(layer.peak_gain).toBeLessThanOrEqual(1);
        }
      });

      // Web Audio exponential ramps throw on zero or negative values, so a
      // recipe with a non-positive frequency would fail at play time.
      test("every frequency sweep stays positive", () => {
        for (const layer of definition.layers) {
          const sweep: SoundEffectFrequencySweep =
            layer.kind === "tone" ? layer.frequency : layer.filter_frequency;
          expect(sweep.start_hz).toBeGreaterThan(0);
          expect(sweep.end_hz).toBeGreaterThan(0);
        }
      });

      // Combat sounds trail their action; anything long would smear across
      // the next swing or hit.
      test("is a short one-shot effect", () => {
        const duration = soundEffectDurationSeconds(definition);
        expect(duration).toBeGreaterThan(0);
        expect(duration).toBeLessThanOrEqual(1);
      });
    });
  }
});
