// music-performance.ts
//
// One theme playing: its own pair of fade gains (dry, and wet into the
// hall) so it can be faded under the next, a gain, panner and hall send per
// layer of the mix, its sequencer, and the notes of the bars ahead. Stepped
// every frame, it plans each bar a little before it is due (a lookahead on
// the audio clock, so a slow frame never makes it late), arranges it, and
// queues its notes; each note is built into nodes only just before it
// sounds, so a bar's worth of voices is never made in one frame. A layer
// the tier does not use fades out over a bar and comes back the same way —
// except into a fight, which hits at once. Pure over the structural Web
// Audio slice.

import type { ILiveGainNode, ILivePannerNode } from "../live-audio-api";
import { arrangeMusicBar } from "./arrange-music-bar";
import { getMusicInstrument } from "./instruments/registry";
import { scheduleMusicNote } from "./instruments/schedule-music-note";
import type { IMusicAudioOutput } from "./music-audio-api";
import { MUSIC_LAYER_MIX } from "./music-layer-mix";
import { createMusicSequencer, nextMusicBar, type IMusicSequencer } from "./music-sequencer";
import { MUSIC_LAYER_IDS, type IMusicNoteEvent, type MusicLayerId } from "./patterns/music-note-event";
import type { IMusicArrangement, MusicTier } from "./themes/MusicThemeDefinition";
import type { MusicThemeId } from "./themes/registry";
import { getResolvedMusicTheme, type IResolvedMusicTheme } from "./themes/resolve-music-theme";

/** A bar is planned this long before it starts. */
export const BAR_LOOKAHEAD_SECONDS = 0.6 as const satisfies number;
/** A note's nodes are built this long before it sounds. */
export const NOTE_LOOKAHEAD_SECONDS = 0.2 as const satisfies number;
/** A note (or a bar) later than this is dropped rather than played late (a hidden tab's frozen frames). */
export const LATE_NOTE_SECONDS = 0.05 as const satisfies number;
/** Fades in and out glide with a time constant of a third of their length. */
const FADE_SHARE = 1 / 3;

interface IMusicLayerNodes {
  gain: ILiveGainNode;
  pan: ILivePannerNode;
  send: ILiveGainNode;
  /** The level last asked of the layer's gain. */
  level: number;
}

interface IQueuedMusicNote {
  at: number;
  seconds: number;
  event: IMusicNoteEvent;
}

export interface IMusicPerformance {
  readonly theme: IResolvedMusicTheme;
  readonly sequencer: IMusicSequencer;
  readonly fade_dry: ILiveGainNode;
  readonly fade_wet: ILiveGainNode;
  readonly layers: Readonly<Record<MusicLayerId, IMusicLayerNodes>>;
  /** When the next bar starts, on the audio clock. */
  next_bar_at: number;
  readonly queue: IQueuedMusicNote[];
  /** Asked to end at the next calm section boundary (another theme is wanted). */
  finish_at_section_end: boolean;
  /** No more bars will be planned. */
  finished: boolean;
  /** When the last note built dies away. */
  last_note_end: number;
  readonly scratch: IMusicNoteEvent[];
}

/** Where a performance plays into: the director's dry bus and its hall. */
export interface IMusicMix {
  dry: ILiveGainNode;
  hall_input: ILiveGainNode;
}

export function createMusicPerformance(
  output: IMusicAudioOutput,
  mix: IMusicMix,
  theme_id: MusicThemeId,
  tier: MusicTier,
  now: number,
  start_delay_seconds: number,
): IMusicPerformance {
  const { context } = output;
  const theme: IResolvedMusicTheme = getResolvedMusicTheme(theme_id);
  const fade_dry = context.createGain();
  fade_dry.gain.value = 1;
  fade_dry.connect(mix.dry);
  const fade_wet = context.createGain();
  fade_wet.gain.value = theme.definition.reverb;
  fade_wet.connect(mix.hall_input);
  const layers = {} as Record<MusicLayerId, IMusicLayerNodes>;
  for (const layer of MUSIC_LAYER_IDS) {
    const gain = context.createGain();
    gain.gain.value = 0;
    const pan = context.createStereoPanner();
    pan.pan.value = MUSIC_LAYER_MIX[layer].pan;
    const send = context.createGain();
    send.gain.value = MUSIC_LAYER_MIX[layer].send;
    gain.connect(pan);
    pan.connect(fade_dry);
    pan.connect(send);
    send.connect(fade_wet);
    layers[layer] = { gain, pan, send, level: 0 };
  }
  return {
    theme,
    sequencer: createMusicSequencer(theme, tier),
    fade_dry,
    fade_wet,
    layers,
    next_bar_at: now + start_delay_seconds,
    queue: [],
    finish_at_section_end: false,
    finished: false,
    last_note_end: now,
    scratch: [],
  };
}

/** Whether the arrangement gives a layer anything to play. */
export function arrangementUsesLayer(arrangement: IMusicArrangement, layer: MusicLayerId): boolean {
  if (layer === "counter") {
    return arrangement.melody?.double !== undefined || arrangement.counter !== undefined;
  }
  return arrangement[layer] !== undefined;
}

function planBar(performance: IMusicPerformance, tier: MusicTier, random: () => number): boolean {
  const step = nextMusicBar(performance.sequencer, performance.theme, tier, {
    finish_at_section_end: performance.finish_at_section_end,
  });
  if (!step) {
    return false;
  }
  const seconds_per_beat: number = 60 / step.bpm;
  const start: number = performance.next_bar_at;
  performance.scratch.length = 0;
  const section = arrangeMusicBar(performance.theme, step, seconds_per_beat, random, performance.scratch);
  for (const event of performance.scratch) {
    performance.queue.push({ at: start + event.beat * seconds_per_beat, seconds: event.beats * seconds_per_beat, event });
  }
  const bar_seconds: number = section.beats_per_bar * seconds_per_beat;
  const arrangement = performance.theme.definition.arrangements[step.tier];
  for (const layer of MUSIC_LAYER_IDS) {
    const nodes = performance.layers[layer];
    const level: number = arrangementUsesLayer(arrangement, layer) ? 1 : 0;
    if (level !== nodes.level) {
      nodes.gain.gain.setTargetAtTime(level, start, step.entering_battle ? 0.02 : bar_seconds / 4);
      nodes.level = level;
    }
  }
  performance.next_bar_at = start + bar_seconds;
  return true;
}

/** Build the nodes of every queued note due within the lookahead (dropping any already too late). */
function scheduleDueNotes(performance: IMusicPerformance, output: IMusicAudioOutput, now: number, random: () => number): void {
  const queue = performance.queue;
  let kept: number = 0;
  for (let i = 0; i < queue.length; i++) {
    const note = queue[i]!;
    if (note.at >= now + NOTE_LOOKAHEAD_SECONDS) {
      queue[kept++] = note;
      continue;
    }
    if (note.at < now - LATE_NOTE_SECONDS) {
      continue;
    }
    const end: number = scheduleMusicNote({
      context: output.context,
      destination: performance.layers[note.event.layer].gain,
      noise: output.noise,
      definition: getMusicInstrument(note.event.instrument),
      midi: note.event.midi,
      velocity: note.event.velocity,
      start: Math.max(note.at, now),
      seconds: note.seconds,
      random,
    });
    performance.last_note_end = Math.max(performance.last_note_end, end);
  }
  queue.length = kept;
}

/** Plan the bars coming due and build the notes about to sound, at `tier`. */
export function stepMusicPerformance(
  performance: IMusicPerformance,
  output: IMusicAudioOutput,
  now: number,
  tier: MusicTier,
  random: () => number,
): void {
  if (!performance.finished && performance.next_bar_at < now - LATE_NOTE_SECONDS) {
    // The clock ran on without us (a hidden tab): pick up from now, not from the bars missed
    performance.next_bar_at = now + LATE_NOTE_SECONDS;
  }
  while (!performance.finished && performance.next_bar_at < now + BAR_LOOKAHEAD_SECONDS) {
    if (!planBar(performance, tier, random)) {
      performance.finished = true;
    }
  }
  scheduleDueNotes(performance, output, now, random);
}

/** Whether a finished performance has nothing left to build. */
export function isPerformanceSpent(performance: IMusicPerformance): boolean {
  return performance.finished && performance.queue.length === 0;
}

/** Fade it out over `seconds` from `now`: no more bars, nothing more queued. */
export function fadeOutMusicPerformance(performance: IMusicPerformance, now: number, seconds: number): void {
  performance.fade_dry.gain.setTargetAtTime(0, now, seconds * FADE_SHARE);
  performance.fade_wet.gain.setTargetAtTime(0, now, seconds * FADE_SHARE);
  performance.finished = true;
  performance.queue.length = 0;
  performance.last_note_end = Math.min(performance.last_note_end, now + seconds);
}

/** Disconnect its nodes (its notes have died away). */
export function disconnectMusicPerformance(performance: IMusicPerformance): void {
  performance.fade_dry.disconnect();
  performance.fade_wet.disconnect();
  for (const layer of MUSIC_LAYER_IDS) {
    const nodes = performance.layers[layer];
    nodes.gain.disconnect();
    nodes.pan.disconnect();
    nodes.send.disconnect();
  }
}
