// ambience-bed.ts
//
// The ambience bed as a live node graph: every layer of
// `ambience-bed-layers.ts` built once — its looping sources (each noise
// started at its own point in the shared buffer, so layers sharing a colour
// never move in step), its filters and a gain starting silent — into the
// ambience bus, with the calls' sends beside them (`ambience-sends.ts`).
// Each frame `applyAmbienceMix` glides the layers' gains and cutoffs (and
// the low-pass over everything) to the mixer's numbers, sending only what
// changed meaningfully (`steer-param.ts`); letting the bed go fades it out
// and stops its sources rather than cutting them. Pure over the structural
// Web Audio slice, so tests build it against a recording fake.

import {
  MUFFLE_OPEN_HZ,
  type ILiveAudioNode,
  type ILiveAudioOutput,
  type ILiveFilterNode,
  type ILiveGainNode,
  type ILiveSourceNode,
} from "../live-audio-api";
import { NOISE_LOOP_SECONDS } from "../noise-buffers";
import type { IAmbienceMix } from "./ambience-mix";
import {
  AMBIENCE_BED_LAYER_IDS,
  AMBIENCE_BED_LAYERS,
  MUFFLE_GLIDE_SECONDS,
  type AmbienceBedLayerId,
  type AmbienceBedSource,
} from "./ambience-bed-layers";
import { createAmbienceSends, type IAmbienceSends } from "./ambience-sends";
import { steerGain, steerHz } from "./steer-param";

/** How long letting the bed go fades it for before its sources stop, in seconds. */
export const BED_RELEASE_SECONDS = 1 as const satisfies number;
const BED_RELEASE_GLIDE_SECONDS = 0.15;

export interface IAmbienceBedLayerNodes {
  gain: ILiveGainNode;
  /** The filter whose cutoff the mix steers, if any. */
  steered: ILiveFilterNode | null;
  sources: ILiveSourceNode[];
  nodes: ILiveAudioNode[];
  sent_gain: number;
  sent_hz: number;
}

export interface IAmbienceBed {
  layers: Record<AmbienceBedLayerId, IAmbienceBedLayerNodes>;
  sends: IAmbienceSends;
  muffle: ILiveFilterNode;
  sent_muffle_hz: number;
  released: boolean;
}

function createSource(
  output: ILiveAudioOutput,
  source: AmbienceBedSource,
  index: number,
  now: number,
): ILiveSourceNode {
  const { context } = output;
  if (source.kind === "oscillator") {
    const oscillator = context.createOscillator();
    oscillator.type = source.waveform;
    oscillator.frequency.setValueAtTime(source.hz, now);
    oscillator.start(now);
    return oscillator;
  }
  const noise = context.createBufferSource();
  noise.buffer = output.noise[source.color];
  noise.loop = true;
  // Each source starts at its own point in the loop
  const loop: number = NOISE_LOOP_SECONDS[source.color];
  noise.start(now, ((index * 1.37 + 0.11) % loop) * 0.98);
  return noise;
}

function createLayer(
  output: ILiveAudioOutput,
  id: AmbienceBedLayerId,
  first_index: number,
  now: number,
): IAmbienceBedLayerNodes {
  const { context } = output;
  const definition = AMBIENCE_BED_LAYERS[id];
  const nodes: ILiveAudioNode[] = [];
  const gain = context.createGain();
  gain.gain.value = 0;
  gain.gain.setValueAtTime(0, now);
  gain.connect(output.ambience);
  nodes.push(gain);

  // The filters in series, ending in the gain
  let head: ILiveAudioNode = gain;
  let steered: ILiveFilterNode | null = null;
  for (let i = definition.filters.length - 1; i >= 0; i--) {
    const spec = definition.filters[i]!;
    const filter = context.createBiquadFilter();
    filter.type = spec.type;
    filter.frequency.value = spec.hz;
    filter.frequency.setValueAtTime(spec.hz, now);
    filter.Q.setValueAtTime(spec.q, now);
    filter.connect(head);
    nodes.push(filter);
    head = filter;
    if (i === definition.filters.length - 1 && definition.hz_key) {
      steered = filter;
    }
  }

  const sources: ILiveSourceNode[] = definition.sources.map((source, i) => {
    const node = createSource(output, source, first_index + i, now);
    nodes.push(node);
    if (source.level !== undefined && source.level !== 1) {
      const level = context.createGain();
      level.gain.setValueAtTime(source.level, now);
      node.connect(level);
      level.connect(head);
      nodes.push(level);
    } else {
      node.connect(head);
    }
    return node;
  });

  const last = definition.filters[definition.filters.length - 1];
  return { gain, steered, sources, nodes, sent_gain: 0, sent_hz: last?.hz ?? 0 };
}

/** Build the bed, silent, into the output's ambience bus. */
export function createAmbienceBed(output: ILiveAudioOutput): IAmbienceBed {
  const now: number = output.context.currentTime;
  const layers = {} as Record<AmbienceBedLayerId, IAmbienceBedLayerNodes>;
  let index = 0;
  for (const id of AMBIENCE_BED_LAYER_IDS) {
    layers[id] = createLayer(output, id, index, now);
    index += AMBIENCE_BED_LAYERS[id].sources.length;
  }
  return {
    layers,
    sends: createAmbienceSends(output.context, output.ambience, now),
    muffle: output.muffle,
    sent_muffle_hz: MUFFLE_OPEN_HZ,
    released: false,
  };
}

/** Glide the bed to a mix at `now`. No allocation: it runs every frame. */
export function applyAmbienceMix(bed: IAmbienceBed, mix: IAmbienceMix, now: number): void {
  if (bed.released) {
    return;
  }
  for (let i = 0; i < AMBIENCE_BED_LAYER_IDS.length; i++) {
    const id = AMBIENCE_BED_LAYER_IDS[i]!;
    const definition = AMBIENCE_BED_LAYERS[id];
    const layer = bed.layers[id];
    layer.sent_gain = steerGain(layer.gain.gain, layer.sent_gain, mix[definition.gain_key], now, definition.glide_seconds);
    if (layer.steered && definition.hz_key) {
      layer.sent_hz = steerHz(layer.steered.frequency, layer.sent_hz, mix[definition.hz_key], now, definition.glide_seconds);
    }
  }
  bed.sent_muffle_hz = steerHz(bed.muffle.frequency, bed.sent_muffle_hz, mix.muffle_hz, now, MUFFLE_GLIDE_SECONDS);
}

/**
 * Let the bed go: every layer fades out and its sources stop once silent,
 * and the low-pass opens again. Calls already playing ring on through the
 * sends; disconnect everything with `disconnectAmbienceBed` once they have.
 */
export function releaseAmbienceBed(bed: IAmbienceBed, now: number): void {
  if (bed.released) {
    return;
  }
  bed.released = true;
  for (const id of AMBIENCE_BED_LAYER_IDS) {
    const layer = bed.layers[id];
    layer.gain.gain.setTargetAtTime(0, now, BED_RELEASE_GLIDE_SECONDS);
    for (const source of layer.sources) {
      source.stop(now + BED_RELEASE_SECONDS);
    }
  }
  bed.muffle.frequency.setTargetAtTime(MUFFLE_OPEN_HZ, now, MUFFLE_GLIDE_SECONDS);
}

/** Disconnect every node the bed built (after `releaseAmbienceBed` has faded it). */
export function disconnectAmbienceBed(bed: IAmbienceBed): void {
  for (const id of AMBIENCE_BED_LAYER_IDS) {
    for (const node of bed.layers[id].nodes) {
      node.disconnect();
    }
  }
  for (const node of bed.sends.nodes) {
    node.disconnect();
  }
}
