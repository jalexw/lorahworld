// live-audio-test-helpers.ts
//
// A recording fake of the live Web Audio slice (`live-audio-api.ts`) for the
// soundscape's tests (bun tests have no DOM): every node remembers what it
// is connected to, every parameter the automation it was sent, every source
// when it started and stopped — so a test can assert on the graph the bed
// builds and on what a frame sends it. Test-only; nothing in the game
// imports it.

import type {
  ILiveAudioContext,
  ILiveAudioNode,
  ILiveAudioOutput,
  ILiveAudioParam,
} from "./live-audio-api";

export interface IRecordedParamEvent {
  method: "set" | "linear" | "exponential" | "target";
  value: number;
  time: number;
  time_constant?: number;
}

export class FakeLiveParam implements ILiveAudioParam {
  value: number;
  readonly events: IRecordedParamEvent[] = [];
  constructor(value: number = 0) {
    this.value = value;
  }
  setValueAtTime(value: number, time: number): this {
    this.events.push({ method: "set", value, time });
    return this;
  }
  linearRampToValueAtTime(value: number, time: number): this {
    this.events.push({ method: "linear", value, time });
    return this;
  }
  exponentialRampToValueAtTime(value: number, time: number): this {
    this.events.push({ method: "exponential", value, time });
    return this;
  }
  setTargetAtTime(value: number, time: number, time_constant: number): this {
    this.events.push({ method: "target", value, time, time_constant });
    return this;
  }
  /** The automation's targets, in order. */
  targets(): number[] {
    return this.events.filter((event) => event.method === "target").map((event) => event.value);
  }
}

export class FakeLiveNode implements ILiveAudioNode {
  readonly connected_to: ILiveAudioNode[] = [];
  disconnected: boolean = false;
  constructor(readonly kind: string) {}
  connect(destination: ILiveAudioNode): ILiveAudioNode {
    this.connected_to.push(destination);
    return destination;
  }
  disconnect(): void {
    this.disconnected = true;
  }
}

export class FakeLiveSource extends FakeLiveNode {
  started_at: number | null = null;
  start_offset: number | null = null;
  stopped_at: number | null = null;
  type: string = "sine";
  buffer: unknown = null;
  loop: boolean = false;
  readonly frequency = new FakeLiveParam(440);
  readonly playbackRate = new FakeLiveParam(1);
  start(when: number = 0, offset?: number): void {
    this.started_at = when;
    this.start_offset = offset ?? null;
  }
  stop(when: number = 0): void {
    this.stopped_at = when;
  }
}

export class FakeLiveGain extends FakeLiveNode {
  readonly gain = new FakeLiveParam(1);
}

export class FakeLiveFilter extends FakeLiveNode {
  type: string = "lowpass";
  readonly frequency = new FakeLiveParam(350);
  readonly Q = new FakeLiveParam(1);
}

export class FakeLiveDelay extends FakeLiveNode {
  readonly delayTime = new FakeLiveParam(0);
}

export class FakeLivePanner extends FakeLiveNode {
  readonly pan = new FakeLiveParam(0);
}

export class FakeLiveContext implements ILiveAudioContext {
  currentTime: number = 10;
  readonly nodes: FakeLiveNode[] = [];
  private track<T extends FakeLiveNode>(node: T): T {
    this.nodes.push(node);
    return node;
  }
  createOscillator(): FakeLiveSource {
    return this.track(new FakeLiveSource("oscillator"));
  }
  createBufferSource(): FakeLiveSource {
    return this.track(new FakeLiveSource("buffer"));
  }
  createGain(): FakeLiveGain {
    return this.track(new FakeLiveGain("gain"));
  }
  createBiquadFilter(): FakeLiveFilter {
    return this.track(new FakeLiveFilter("filter"));
  }
  createDelay(): FakeLiveDelay {
    return this.track(new FakeLiveDelay("delay"));
  }
  createStereoPanner(): FakeLivePanner {
    return this.track(new FakeLivePanner("panner"));
  }
  /** Every node of a kind created so far. */
  all<T extends FakeLiveNode>(kind: string): T[] {
    return this.nodes.filter((node) => node.kind === kind) as T[];
  }
}

export interface IFakeLiveOutput extends ILiveAudioOutput {
  context: FakeLiveContext;
  ambience: FakeLiveGain;
  effects: FakeLiveGain;
  muffle: FakeLiveFilter;
}

export const FAKE_NOISE = {
  white: { fake: "white noise" },
  pink: { fake: "pink noise" },
  brown: { fake: "brown noise" },
} as const;

/** A fake output: a context, the two buses and the muffle, outside the context's node list. */
export function createFakeLiveOutput(): IFakeLiveOutput {
  const muffle = new FakeLiveFilter("muffle");
  muffle.frequency.value = 20000;
  return {
    context: new FakeLiveContext(),
    ambience: new FakeLiveGain("ambience bus"),
    effects: new FakeLiveGain("effects bus"),
    muffle,
    noise: FAKE_NOISE,
  };
}

/** A fixed, repeating sequence standing in for Math.random. */
export function sequenceRandom(values: readonly number[] = [0.13, 0.71, 0.42, 0.95, 0.27, 0.58, 0.04, 0.86]): () => number {
  let i = 0;
  return (): number => values[i++ % values.length]!;
}
