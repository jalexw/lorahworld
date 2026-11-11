// music-director.ts
//
// The soundtrack's conductor, stepped every frame: from the place (the
// setting and its theme, `music-setting.ts`) and the danger
// (`combat-threat.ts`) it eases the intensity, picks the tier, and keeps
// the right theme playing — a change of place (into a dungeon, out of the
// tutorial) fades the old theme out and brings the new one in a moment
// later; nightfall or daybreak lets the current theme finish its phrase
// first; a calm theme that has played its fill rests a while, the world's
// own sounds alone, until the rest is over or danger stirs. Every theme
// plays through one dry bus and one shared hall (a convolver over the made
// impulse, `reverb-impulse.ts`) into the music bus. Pure over the
// structural Web Audio slice; the randomness is passed in.

import type { ILiveGainNode } from "../live-audio-api";
import type { IMusicAudioOutput, IMusicConvolverNode } from "./music-audio-api";
import { resolveMusicTier, stepMusicIntensity } from "./music-intensity";
import {
  createMusicPerformance,
  disconnectMusicPerformance,
  fadeOutMusicPerformance,
  isPerformanceSpent,
  stepMusicPerformance,
  type IMusicPerformance,
} from "./music-performance";
import {
  isChangeOfPlace,
  musicBaseIntensity,
  MUSIC_SETTING_THEMES,
  resolveMusicSetting,
  type IMusicWorldContext,
  type MusicSetting,
} from "./music-setting";
import { REVERB_SECONDS } from "./reverb-impulse";
import type { MusicTier } from "./themes/MusicThemeDefinition";

/** A theme faded out for a change of place takes this long, and the next one starts this long after. */
export const PLACE_FADE_SECONDS = 2.5 as const satisfies number;
export const PLACE_START_DELAY_SECONDS = 1.5 as const satisfies number;
/** Leaving the game (or the world going away) fades the music this fast. */
export const RELEASE_FADE_SECONDS = 1.2 as const satisfies number;
/** The very first theme waits this long, so its first bar is not planned in the frame the graph appears. */
const FIRST_START_DELAY_SECONDS = 0.25;
/** The hall's return, against the dry sound. */
const HALL_LEVEL = 0.8;

interface IRetiredPerformance {
  performance: IMusicPerformance;
  /** When its nodes can be disconnected: its last note and the hall's tail have died away. */
  disconnect_at: number;
}

export interface IMusicDirector {
  readonly output: IMusicAudioOutput;
  readonly dry: ILiveGainNode;
  readonly hall: IMusicConvolverNode;
  readonly hall_input: ILiveGainNode;
  readonly hall_return: ILiveGainNode;
  setting: MusicSetting | null;
  intensity: number;
  tier: MusicTier;
  current: { performance: IMusicPerformance; setting: MusicSetting } | null;
  readonly retired: IRetiredPerformance[];
  /** While set (on the audio clock), a rest: nothing plays until then unless danger stirs. */
  resting_until: number | null;
  /** Whether a theme has started since the director was made (the first waits a moment). */
  started: boolean;
}

export function createMusicDirector(output: IMusicAudioOutput): IMusicDirector {
  const { context } = output;
  const dry = context.createGain();
  dry.connect(output.music);
  const hall_input = context.createGain();
  const hall = context.createConvolver();
  hall.normalize = true;
  hall.buffer = output.reverb;
  const hall_return = context.createGain();
  hall_return.gain.value = HALL_LEVEL;
  hall_input.connect(hall);
  hall.connect(hall_return);
  hall_return.connect(output.music);
  return {
    output,
    dry,
    hall,
    hall_input,
    hall_return,
    setting: null,
    intensity: 0,
    tier: "calm",
    current: null,
    retired: [],
    resting_until: null,
    started: false,
  };
}

function retire(director: IMusicDirector, now: number, fade_seconds: number | null): void {
  const current = director.current;
  if (!current) {
    return;
  }
  director.current = null;
  const { performance } = current;
  if (fade_seconds !== null) {
    fadeOutMusicPerformance(performance, now, fade_seconds);
  }
  // A fade reaches silence (well under a percent) by twice its length
  const quiet_at: number = fade_seconds === null ? performance.last_note_end : now + 2 * fade_seconds;
  director.retired.push({ performance, disconnect_at: quiet_at + REVERB_SECONDS });
}

function disconnectRetired(director: IMusicDirector, now: number): void {
  for (let i = director.retired.length - 1; i >= 0; i--) {
    const retired = director.retired[i]!;
    if (now >= retired.disconnect_at) {
      disconnectMusicPerformance(retired.performance);
      director.retired.splice(i, 1);
    }
  }
}

function startTheme(director: IMusicDirector, setting: MusicSetting, now: number, delay: number): void {
  const performance = createMusicPerformance(
    director.output,
    { dry: director.dry, hall_input: director.hall_input },
    MUSIC_SETTING_THEMES[setting].theme,
    director.tier,
    now,
    director.started ? delay : Math.max(delay, FIRST_START_DELAY_SECONDS),
  );
  director.current = { performance, setting };
  director.started = true;
  director.resting_until = null;
}

/**
 * One frame: `threat` is the danger now (`resolveMusicThreat`), `delta` the
 * frame's seconds, `now` the audio clock, `random` for the bars' variety
 * and the rests' lengths.
 */
export function stepMusicDirector(
  director: IMusicDirector,
  context: IMusicWorldContext,
  threat: number,
  delta: number,
  now: number,
  random: () => number,
): void {
  disconnectRetired(director, now);
  const setting: MusicSetting | null = resolveMusicSetting(context, director.setting);
  director.setting = setting;
  const base: number = setting === null ? 0 : musicBaseIntensity(setting, context);
  director.intensity = stepMusicIntensity(director.intensity, Math.max(base, threat), delta);
  director.tier = resolveMusicTier(director.tier, director.intensity);
  if (setting === null) {
    retire(director, now, RELEASE_FADE_SECONDS);
    director.resting_until = null;
    return;
  }
  let delay: number = 0;
  const current = director.current;
  if (current && MUSIC_SETTING_THEMES[current.setting].theme !== MUSIC_SETTING_THEMES[setting].theme) {
    if (isChangeOfPlace(current.setting, setting)) {
      retire(director, now, PLACE_FADE_SECONDS);
      delay = PLACE_START_DELAY_SECONDS;
    } else {
      current.performance.finish_at_section_end = true;
    }
  }
  if (director.current && isPerformanceSpent(director.current.performance)) {
    const { performance } = director.current;
    const rest = performance.theme.definition.rest;
    retire(director, now, null);
    if (!performance.finish_at_section_end && rest) {
      const [shortest, longest] = rest.seconds;
      director.resting_until = now + shortest + (longest - shortest) * random();
    }
    // The next theme comes in on the bar line the last one ended at
    delay = Math.max(delay, performance.next_bar_at - now);
  }
  if (!director.current) {
    if (director.resting_until !== null && now < director.resting_until && director.tier === "calm") {
      return;
    }
    startTheme(director, setting, now, delay);
  }
  stepMusicPerformance(director.current!.performance, director.output, now, director.tier, random);
}

/** Fade everything out (leaving the game); `disconnectMusicDirector` once it has died away. */
export function releaseMusicDirector(director: IMusicDirector, now: number): number {
  retire(director, now, RELEASE_FADE_SECONDS);
  director.setting = null;
  return Math.max(now, ...director.retired.map((retired) => retired.disconnect_at)) - now;
}

/** Disconnect every node it made. */
export function disconnectMusicDirector(director: IMusicDirector): void {
  for (const retired of director.retired) {
    disconnectMusicPerformance(retired.performance);
  }
  director.retired.length = 0;
  if (director.current) {
    disconnectMusicPerformance(director.current.performance);
    director.current = null;
  }
  director.dry.disconnect();
  director.hall_input.disconnect();
  director.hall.disconnect();
  director.hall_return.disconnect();
}
