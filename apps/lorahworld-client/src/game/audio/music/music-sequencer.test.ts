import { describe, expect, test } from "bun:test";
import { createMusicSequencer, nextMusicBar, type IMusicBarStep } from "./music-sequencer";
import type { MusicTier } from "./themes/MusicThemeDefinition";
import { getResolvedMusicTheme } from "./themes/resolve-music-theme";

const meadow = getResolvedMusicTheme("greenwold_morning");
const crypt = getResolvedMusicTheme("under_the_old_stones");
const KEEP_GOING = { finish_at_section_end: false };

function play(theme: typeof meadow, tiers: readonly MusicTier[], start: MusicTier = tiers[0]!): (IMusicBarStep | null)[] {
  const sequencer = createMusicSequencer(theme, start);
  return tiers.map((tier) => nextMusicBar(sequencer, theme, tier, KEEP_GOING));
}

function calmFormBars(theme: typeof meadow): number {
  return theme.definition.calm_form.reduce((sum, id) => sum + theme.sections[id]!.bars, 0);
}

describe("the music sequencer", () => {
  test("walks the calm form section by section, bar by bar", () => {
    const steps = play(meadow, Array<MusicTier>(16).fill("calm"));
    expect(steps.slice(0, 5).map((step) => [step!.section_id, step!.bar_in_section])).toEqual([
      ["intro", 0],
      ["intro", 1],
      ["intro", 2],
      ["intro", 3],
      ["a", 0],
    ]);
    expect(steps[12]).toMatchObject({ section_id: "b", bar_in_section: 0, tier: "calm", bpm: meadow.definition.tempo.calm });
  });

  test("a fight cuts into the battle form at the very next bar, at the battle tempo", () => {
    const steps = play(meadow, ["calm", "calm", "battle"]);
    expect(steps[2]).toMatchObject({
      section_id: "battle_a",
      bar_in_section: 0,
      tier: "battle",
      entering_battle: true,
      bpm: meadow.definition.tempo.battle,
    });
  });

  test("a theme starting mid-fight comes in at full tilt", () => {
    expect(play(meadow, ["battle"])[0]).toMatchObject({ section_id: "battle_a", entering_battle: true });
  });

  test("the fight plays its section out before the calm comes back, and the tempo eases down", () => {
    const steps = play(meadow, ["battle", "battle", "stirring", "stirring", "stirring", "stirring", "stirring", "stirring", "stirring", "stirring"]);
    // Still the battle section, played as battle, while it lasts
    expect(steps.slice(0, 8).every((step) => step!.section_id === "battle_a" && step!.tier === "battle")).toBe(true);
    expect(steps[8]).toMatchObject({ section_id: "intro", bar_in_section: 0, tier: "stirring" });
    expect(steps[8]!.bpm).toBeLessThan(meadow.definition.tempo.battle);
    expect(steps[8]!.bpm).toBeGreaterThan(meadow.definition.tempo.stirring);
    expect(steps[9]!.bpm).toBeLessThan(steps[8]!.bpm);
  });

  test("the tempo glides between calm and stirring rather than jumping", () => {
    const steps = play(meadow, ["calm", "stirring", "stirring", "stirring", "stirring", "stirring", "stirring", "stirring"]);
    const tempos = steps.map((step) => step!.bpm);
    expect(tempos[1]).toBeGreaterThan(tempos[0]!);
    expect(tempos[1]).toBeLessThan(meadow.definition.tempo.stirring);
    expect(tempos[7]).toBe(meadow.definition.tempo.stirring);
  });

  test("asked to finish, it ends at the next calm section boundary", () => {
    const sequencer = createMusicSequencer(meadow, "calm");
    nextMusicBar(sequencer, meadow, "calm", KEEP_GOING);
    nextMusicBar(sequencer, meadow, "calm", KEEP_GOING);
    const finishing = { finish_at_section_end: true };
    expect(nextMusicBar(sequencer, meadow, "calm", finishing)).toMatchObject({ section_id: "intro", bar_in_section: 2 });
    expect(nextMusicBar(sequencer, meadow, "calm", finishing)).toMatchObject({ section_id: "intro", bar_in_section: 3 });
    expect(nextMusicBar(sequencer, meadow, "calm", finishing)).toBeNull();
  });

  test("a calm theme rests after its plays — unless something is stirring", () => {
    const after_plays: number = meadow.definition.rest!.after_plays;
    const bars: number = calmFormBars(meadow) * after_plays;
    const resting = play(meadow, Array<MusicTier>(bars + 1).fill("calm"));
    expect(resting.slice(0, bars).every((step) => step !== null)).toBe(true);
    expect(resting[bars]).toBeNull();
    const stirred = play(meadow, [...Array<MusicTier>(bars).fill("calm"), "stirring"]);
    expect(stirred[bars]).toMatchObject({ section_id: "intro", bar_in_section: 0 });
  });

  test("a theme without a rest plays on", () => {
    const bars: number = calmFormBars(crypt) * 3;
    expect(play(crypt, Array<MusicTier>(bars).fill("stirring")).every((step) => step !== null)).toBe(true);
  });
});
