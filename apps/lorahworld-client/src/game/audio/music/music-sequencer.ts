// music-sequencer.ts
//
// Where a theme is up to, bar by bar: which section of which form (the
// calm one, or the battle one), which bar of it, how many times the calm
// form has come round, and the tempo. Asked for the next bar with the
// tier the danger has reached it moves on — into the battle form at the
// very next bar when a fight starts (a fight cannot wait for the end of a
// phrase), back to the calm form only once a battle section has played
// out, gliding the tempo toward the tier's — and says when the theme is
// done: at the end of a section when the director wants another theme,
// or after its calm plays when it should rest. Pure.

import type { MusicTier } from "./themes/MusicThemeDefinition";
import type { IResolvedMusicTheme } from "./themes/resolve-music-theme";
import type { IMusicBarPlan } from "./arrange-music-bar";

export interface IMusicSequencer {
  form: "calm" | "battle";
  form_index: number;
  bar_in_section: number;
  /** Times the calm form has been played all the way through. */
  calm_plays: number;
  bpm: number;
  /** Whether the first bar is still to be played (nothing to move on from yet). */
  at_start: boolean;
}

export interface IMusicNextBarOptions {
  /** End at the next section boundary of the calm form (the director has another theme to play). */
  finish_at_section_end: boolean;
}

export interface IMusicBarStep extends IMusicBarPlan {
  bpm: number;
  /** The first bar of a fight: the tempo jumps rather than glides. */
  entering_battle: boolean;
}

/** A tempo change closes half the gap a bar, then snaps within this many beats per minute. */
const TEMPO_GLIDE_SHARE = 0.5;
const TEMPO_SNAP_BPM = 1;

export function createMusicSequencer(theme: IResolvedMusicTheme, tier: MusicTier): IMusicSequencer {
  const battle: boolean = tier === "battle";
  return {
    form: battle ? "battle" : "calm",
    form_index: 0,
    bar_in_section: 0,
    calm_plays: 0,
    bpm: theme.definition.tempo[tier],
    at_start: true,
  };
}

function formSections(theme: IResolvedMusicTheme, form: IMusicSequencer["form"]): readonly string[] {
  return form === "battle" ? theme.definition.battle_form : theme.definition.calm_form;
}

/** Step past the bar just played; returns whether a section (and whether the whole form) ended. */
function advance(sequencer: IMusicSequencer, theme: IResolvedMusicTheme): { section_ended: boolean; form_ended: boolean } {
  const sections = formSections(theme, sequencer.form);
  const section = theme.sections[sections[sequencer.form_index]!]!;
  sequencer.bar_in_section += 1;
  if (sequencer.bar_in_section < section.bars) {
    return { section_ended: false, form_ended: false };
  }
  sequencer.bar_in_section = 0;
  sequencer.form_index += 1;
  if (sequencer.form_index < sections.length) {
    return { section_ended: true, form_ended: false };
  }
  sequencer.form_index = 0;
  if (sequencer.form === "calm") {
    sequencer.calm_plays += 1;
  }
  return { section_ended: true, form_ended: true };
}

/**
 * The next bar to play at `tier`, or null when the theme is done (it ended
 * at a section boundary as asked, or it has played its calm form enough
 * times to rest and nothing is stirring).
 */
export function nextMusicBar(
  sequencer: IMusicSequencer,
  theme: IResolvedMusicTheme,
  tier: MusicTier,
  options: IMusicNextBarOptions,
): IMusicBarStep | null {
  let section_ended: boolean = sequencer.at_start;
  let form_ended: boolean = false;
  if (!sequencer.at_start) {
    ({ section_ended, form_ended } = advance(sequencer, theme));
  }
  const first_bar: boolean = sequencer.at_start;
  sequencer.at_start = false;
  // A theme starting in the middle of a fight comes in at full tilt
  let entering_battle: boolean = first_bar && sequencer.form === "battle";
  if (tier === "battle" && sequencer.form === "calm") {
    sequencer.form = "battle";
    sequencer.form_index = 0;
    sequencer.bar_in_section = 0;
    entering_battle = true;
  } else if (tier !== "battle" && sequencer.form === "battle" && section_ended) {
    sequencer.form = "calm";
    sequencer.form_index = Math.min(theme.definition.calm_return ?? 0, theme.definition.calm_form.length - 1);
    sequencer.bar_in_section = 0;
  } else if (sequencer.form === "calm" && section_ended && !first_bar) {
    const rest = theme.definition.rest;
    if (options.finish_at_section_end || (form_ended && tier === "calm" && rest && sequencer.calm_plays >= rest.after_plays)) {
      return null;
    }
  }
  const target: number = sequencer.form === "battle" ? theme.definition.tempo.battle : theme.definition.tempo[tier];
  if (entering_battle) {
    sequencer.bpm = target;
  } else {
    sequencer.bpm += (target - sequencer.bpm) * TEMPO_GLIDE_SHARE;
    if (Math.abs(target - sequencer.bpm) < TEMPO_SNAP_BPM) {
      sequencer.bpm = target;
    }
  }
  const sections = formSections(theme, sequencer.form);
  return {
    section_id: sections[sequencer.form_index]!,
    bar_in_section: sequencer.bar_in_section,
    tier: sequencer.form === "battle" ? "battle" : tier,
    bpm: sequencer.bpm,
    entering_battle,
  };
}
