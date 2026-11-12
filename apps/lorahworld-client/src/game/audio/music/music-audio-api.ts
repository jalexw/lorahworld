// music-audio-api.ts
//
// The slice of the Web Audio API the soundtrack needs on top of the live
// one (`../live-audio-api.ts`): an oscillator's `detune` steered by a
// vibrato curve (`setValueCurveAtTime`), and a convolver for the music's
// hall. A real `AudioContext` satisfies it structurally; the tests drive
// the music with the recording fake (`../live-audio-test-helpers.ts`).

import type {
  ILiveAudioContext,
  ILiveAudioNode,
  ILiveAudioParam,
  ILiveFilterNode,
  ILiveOscillatorNode,
  INoiseBuffers,
} from "../live-audio-api";

export interface IMusicAudioParam extends ILiveAudioParam {
  /** Follow `values` evenly spread over `duration` seconds from `startTime`. */
  setValueCurveAtTime(values: Float32Array, startTime: number, duration: number): unknown;
  /**
   * "k-rate" evaluates the automation once per 128-sample block instead of
   * every sample: a biquad then recomputes its coefficients a few hundred
   * times a second rather than tens of thousands — inaudible on a voice's
   * slow filter sweep or vibrato, and far cheaper with many voices.
   */
  automationRate: "a-rate" | "k-rate";
}

export interface IMusicOscillatorNode extends ILiveOscillatorNode {
  readonly frequency: IMusicAudioParam;
  /** Pitch offset in cents (the vibrato rides on it). */
  readonly detune: IMusicAudioParam;
}

export interface IMusicFilterNode extends ILiveFilterNode {
  readonly frequency: IMusicAudioParam;
  readonly Q: IMusicAudioParam;
}

export interface IMusicConvolverNode extends ILiveAudioNode {
  buffer: unknown;
  normalize: boolean;
}

export interface IMusicAudioContext extends ILiveAudioContext {
  createOscillator(): IMusicOscillatorNode;
  createBiquadFilter(): IMusicFilterNode;
  createConvolver(): IMusicConvolverNode;
}

/** Where the soundtrack plays into: the shared context, the music bus, the noise loops and the hall. */
export interface IMusicAudioOutput {
  context: IMusicAudioContext;
  music: ILiveAudioNode;
  noise: INoiseBuffers;
  /** The stereo impulse response the music's convolver rings with. */
  reverb: unknown;
}
