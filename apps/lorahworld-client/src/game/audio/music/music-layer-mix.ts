// music-layer-mix.ts
//
// Where each part sits in the stereo picture and how much of it rings
// through the hall: the tune near the middle, its double and the harp to
// either side, the held chords and the bells wet and wide, the bass and the
// drums dry and centred so they stay tight. Pure data.

import type { MusicLayerId } from "./patterns/music-note-event";

export interface IMusicLayerMix {
  /** Stereo position in [-1, 1]. */
  readonly pan: number;
  /** How much of it is sent to the hall, in [0, 1] (the theme's reverb scales it). */
  readonly send: number;
}

export const MUSIC_LAYER_MIX: Readonly<Record<MusicLayerId, IMusicLayerMix>> = {
  melody: { pan: 0.08, send: 0.55 },
  counter: { pan: -0.3, send: 0.6 },
  harmony: { pan: 0.25, send: 0.8 },
  arpeggio: { pan: -0.4, send: 0.5 },
  bass: { pan: 0, send: 0.15 },
  percussion: { pan: 0.05, send: 0.25 },
  sparkle: { pan: 0.45, send: 0.9 },
};
