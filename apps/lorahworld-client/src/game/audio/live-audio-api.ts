// live-audio-api.ts
//
// The slice of the Web Audio API the continuous sounds need on top of what a
// one-shot recipe uses (`scheduleSoundEffect.ts`): parameters steered live
// with `setTargetAtTime`, looping sources started part-way into their
// buffer, delay lines, stereo panners, and disconnecting what is done. A
// real `AudioContext` satisfies it structurally; tests drive the ambience
// with a recording fake instead (`ambience/ambience-test-helpers.ts`), as
// bun tests have no DOM.

import type {
  ISoundEffectAudioContext,
  ISoundEffectAudioNode,
  ISoundEffectAudioParam,
} from "./scheduleSoundEffect";

export interface ILiveAudioParam extends ISoundEffectAudioParam {
  value: number;
  /** Glide exponentially toward `target` from `startTime` (no zipper noise). */
  setTargetAtTime(target: number, startTime: number, timeConstant: number): unknown;
}

export interface ILiveAudioNode extends ISoundEffectAudioNode {
  disconnect(): unknown;
}

export interface ILiveGainNode extends ILiveAudioNode {
  readonly gain: ILiveAudioParam;
}

export interface ILiveFilterNode extends ILiveAudioNode {
  type: string;
  readonly frequency: ILiveAudioParam;
  readonly Q: ILiveAudioParam;
}

export interface ILiveSourceNode extends ILiveAudioNode {
  start(when?: number, offset?: number): unknown;
  stop(when?: number): unknown;
}

export interface ILiveBufferSourceNode extends ILiveSourceNode {
  buffer: unknown;
  loop: boolean;
  readonly playbackRate: ILiveAudioParam;
}

export interface ILiveOscillatorNode extends ILiveSourceNode {
  type: string;
  readonly frequency: ILiveAudioParam;
}

export interface ILiveDelayNode extends ILiveAudioNode {
  readonly delayTime: ILiveAudioParam;
}

export interface ILivePannerNode extends ILiveAudioNode {
  readonly pan: ILiveAudioParam;
}

export interface ILiveAudioContext extends ISoundEffectAudioContext {
  createGain(): ILiveGainNode;
  createBiquadFilter(): ILiveFilterNode;
  createBufferSource(): ILiveBufferSourceNode;
  createOscillator(): ILiveOscillatorNode;
  createDelay(maxDelayTime?: number): ILiveDelayNode;
  createStereoPanner(): ILivePannerNode;
}

/** The low-pass over both buses wide open (inaudible): where it rests unless under water. */
export const MUFFLE_OPEN_HZ = 20000 as const satisfies number;

/** The three looping noise buffers every noise layer draws on. */
export interface INoiseBuffers {
  white: unknown;
  pink: unknown;
  brown: unknown;
}

/**
 * Where the soundscape plays into: the shared context, the ambience bus (the
 * bed, the calls, the thunder), the effects bus (combat, footsteps) and the
 * low-pass both feed through (opened wide unless the camera is under water).
 */
export interface ILiveAudioOutput {
  context: ILiveAudioContext;
  ambience: ILiveAudioNode;
  effects: ILiveAudioNode;
  muffle: ILiveFilterNode;
  noise: INoiseBuffers;
}
