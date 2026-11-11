// MusicThemeDefinition.ts
//
// A piece of the soundtrack as data: its key (a tonic and a mode), its
// metre, a tempo for each intensity tier, its sections — a chord line and
// the tune over it, in the score notation (`../melody-notation.ts`,
// `../chord-notation.ts`) — the order the calm and the battle sections play
// in, and an arrangement per tier: which instrument takes the tune (and
// doubles it), which patterns accompany it. The same theme blends from calm
// through stirring to battle as the danger rises: the drums come in, the
// arrangement thickens, the tempo climbs, and at full danger it moves into
// its battle sections (often a darker mode on the same tonic).

import type { MusicInstrumentId } from "../instruments/registry";
import type { MusicModeId } from "../music-theory";
import type { ArpeggioPatternId } from "../patterns/arpeggio-patterns";
import type { BassPatternId } from "../patterns/bass-patterns";
import type { HarmonyPatternId } from "../patterns/harmony-patterns";
import type { PercussionPatternId } from "../patterns/percussion-patterns";
import type { SparklePatternId } from "../patterns/sparkle-patterns";

export const MUSIC_TIERS = ["calm", "stirring", "battle"] as const satisfies readonly string[];

/** How hard the music is playing: travelling, danger close, fighting. */
export type MusicTier = (typeof MUSIC_TIERS)[number];

export interface IMusicPart {
  readonly instrument: MusicInstrumentId;
  /** Octaves from the theme's tonic (the tune is written around the tonic). */
  readonly octave: number;
  /** Scales every note's velocity (default 1). */
  readonly velocity?: number;
}

export interface IMusicPatternPart<Pattern extends string> extends IMusicPart {
  readonly pattern: Pattern;
}

/** Who plays what in one tier. A part left out is silent in that tier. */
export interface IMusicArrangement {
  readonly melody?: IMusicPart & { readonly double?: IMusicPart };
  readonly counter?: IMusicPart;
  readonly harmony?: IMusicPatternPart<HarmonyPatternId>;
  readonly arpeggio?: IMusicPatternPart<ArpeggioPatternId>;
  readonly bass?: IMusicPatternPart<BassPatternId>;
  readonly percussion?: { readonly pattern: PercussionPatternId; readonly velocity?: number };
  readonly sparkle?: IMusicPatternPart<SparklePatternId>;
}

export interface IMusicSectionDefinition {
  /** One chord per bar, or several sharing it (`"1 | 7 | 4 5 | 1"`). */
  readonly chords: string;
  /** The tune, bar for bar with the chords; a section without one is an interlude. */
  readonly melody?: string;
  /** A second line under the tune (the counter part plays it). */
  readonly counter?: string;
  /** A mode other than the theme's for this section (a battle's darker colour). */
  readonly mode?: MusicModeId;
  /** A metre other than the theme's (a waltz's battle in four). */
  readonly beats_per_bar?: number;
}

export interface IMusicThemeDefinition {
  readonly title: string;
  /** Where it plays and what it sounds like, for the wiki and the tests' reading. */
  readonly description: string;
  /** MIDI note of the tonic, in the octave the tune is written. */
  readonly tonic: number;
  readonly mode: MusicModeId;
  readonly beats_per_bar: number;
  /** Beats per minute in each tier. */
  readonly tempo: Readonly<Record<MusicTier, number>>;
  readonly sections: Readonly<Record<string, IMusicSectionDefinition>>;
  /** The calm and stirring tiers play these sections in turn, round and round. */
  readonly calm_form: readonly string[];
  /** The battle tier plays these. */
  readonly battle_form: readonly string[];
  /** Where in the calm form the music comes back to after a fight. */
  readonly calm_return?: number;
  readonly arrangements: Readonly<Record<MusicTier, IMusicArrangement>>;
  /** How much of it rings through the hall, in [0, 1]. */
  readonly reverb: number;
  /**
   * After this many plays through the calm form the theme rests a while (the
   * world's own sounds alone), as long as nothing is stirring; omitted, it
   * plays on.
   */
  readonly rest?: { readonly after_plays: number; readonly seconds: readonly [number, number] };
}
