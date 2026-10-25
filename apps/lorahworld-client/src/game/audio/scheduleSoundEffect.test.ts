import { describe, expect, test } from "bun:test";
import {
  scheduleSoundEffect,
  type ISoundEffectAudioContext,
  type ISoundEffectAudioNode,
  type ISoundEffectAudioParam,
} from "./scheduleSoundEffect";
import type { SoundEffectDefinition } from "./SoundEffectDefinition";
import SOUND_EFFECTS from "./sound-effects";

/**
 * A recording fake of the Web Audio slice the interpreter uses, so tests can
 * assert on the node graph and parameter automation a recipe schedules.
 */

interface ScheduledParamEvent {
  method: "set" | "linear" | "exponential";
  value: number;
  time: number;
}

class FakeAudioParam implements ISoundEffectAudioParam {
  readonly events: ScheduledParamEvent[] = [];

  setValueAtTime(value: number, startTime: number): this {
    this.events.push({ method: "set", value, time: startTime });
    return this;
  }
  linearRampToValueAtTime(value: number, endTime: number): this {
    this.events.push({ method: "linear", value, time: endTime });
    return this;
  }
  exponentialRampToValueAtTime(value: number, endTime: number): this {
    this.events.push({ method: "exponential", value, time: endTime });
    return this;
  }
}

class FakeAudioNode implements ISoundEffectAudioNode {
  readonly connectedTo: ISoundEffectAudioNode[] = [];

  connect(destination: ISoundEffectAudioNode): ISoundEffectAudioNode {
    this.connectedTo.push(destination);
    return destination;
  }
}

class FakeSourceNode extends FakeAudioNode {
  startedAt: number | null = null;
  stoppedAt: number | null = null;

  start(when?: number): void {
    this.startedAt = when ?? 0;
  }
  stop(when?: number): void {
    this.stoppedAt = when ?? 0;
  }
}

class FakeOscillatorNode extends FakeSourceNode {
  type: string = "sine";
  readonly frequency = new FakeAudioParam();
}

class FakeGainNode extends FakeAudioNode {
  readonly gain = new FakeAudioParam();
}

class FakeBufferSourceNode extends FakeSourceNode {
  buffer: unknown = null;
  loop: boolean = false;
}

class FakeBiquadFilterNode extends FakeAudioNode {
  type: string = "lowpass";
  readonly frequency = new FakeAudioParam();
  readonly Q = new FakeAudioParam();
}

class FakeAudioContext implements ISoundEffectAudioContext {
  readonly currentTime: number = 10;
  readonly oscillators: FakeOscillatorNode[] = [];
  readonly gains: FakeGainNode[] = [];
  readonly bufferSources: FakeBufferSourceNode[] = [];
  readonly filters: FakeBiquadFilterNode[] = [];

  createOscillator(): FakeOscillatorNode {
    const node = new FakeOscillatorNode();
    this.oscillators.push(node);
    return node;
  }
  createGain(): FakeGainNode {
    const node = new FakeGainNode();
    this.gains.push(node);
    return node;
  }
  createBufferSource(): FakeBufferSourceNode {
    const node = new FakeBufferSourceNode();
    this.bufferSources.push(node);
    return node;
  }
  createBiquadFilter(): FakeBiquadFilterNode {
    const node = new FakeBiquadFilterNode();
    this.filters.push(node);
    return node;
  }
}

const NOISE_BUFFER = { fake: "noise buffer" };

function schedule(definition: SoundEffectDefinition): {
  context: FakeAudioContext;
  destination: FakeAudioNode;
  duration: number;
} {
  const context = new FakeAudioContext();
  const destination = new FakeAudioNode();
  const duration = scheduleSoundEffect({
    context,
    destination,
    noise_buffer: NOISE_BUFFER,
    definition,
  });
  return { context, destination, duration };
}

describe("scheduleSoundEffect", () => {
  test("a tone layer plays an oscillator through its envelope gain", () => {
    const { context, destination, duration } = schedule({
      layers: [
        {
          kind: "tone",
          waveform: "sawtooth",
          frequency: { start_hz: 200, end_hz: 50 },
          duration_seconds: 0.25,
          attack_seconds: 0.01,
          peak_gain: 0.4,
        },
      ],
    });

    expect(duration).toBeCloseTo(0.25);
    expect(context.oscillators).toHaveLength(1);
    expect(context.bufferSources).toHaveLength(0);

    const [oscillator] = context.oscillators;
    const [envelope] = context.gains;
    expect(oscillator!.type).toBe("sawtooth");
    // Starts at the context's current time and stops at the layer's end
    expect(oscillator!.startedAt).toBeCloseTo(10);
    expect(oscillator!.stoppedAt).toBeCloseTo(10.25);
    // Frequency glides exponentially from start_hz to end_hz over the layer
    expect(oscillator!.frequency.events).toEqual([
      { method: "set", value: 200, time: 10 },
      { method: "exponential", value: 50, time: 10.25 },
    ]);
    // Oscillator → envelope gain → destination
    expect(oscillator!.connectedTo).toEqual([envelope!]);
    expect(envelope!.connectedTo).toEqual([destination]);
  });

  test("a noise layer loops the noise buffer through its filter", () => {
    const { context, destination } = schedule({
      layers: [
        {
          kind: "noise",
          filter_type: "bandpass",
          filter_frequency: { start_hz: 1400, end_hz: 350 },
          filter_q: 1.2,
          duration_seconds: 0.2,
          attack_seconds: 0.03,
          peak_gain: 0.5,
        },
      ],
    });

    expect(context.oscillators).toHaveLength(0);
    const [source] = context.bufferSources;
    const [filter] = context.filters;
    const [envelope] = context.gains;

    expect(source!.buffer).toBe(NOISE_BUFFER);
    expect(source!.loop).toBe(true);
    expect(source!.startedAt).toBeCloseTo(10);
    expect(source!.stoppedAt).toBeCloseTo(10.2);
    expect(filter!.type).toBe("bandpass");
    expect(filter!.frequency.events).toEqual([
      { method: "set", value: 1400, time: 10 },
      { method: "exponential", value: 350, time: 10.2 },
    ]);
    expect(filter!.Q.events).toEqual([
      { method: "set", value: 1.2, time: 10 },
    ]);
    // Noise source → filter → envelope gain → destination
    expect(source!.connectedTo).toEqual([filter!]);
    expect(filter!.connectedTo).toEqual([envelope!]);
    expect(envelope!.connectedTo).toEqual([destination]);
  });

  test("the envelope rises from silence to peak and decays back by the end", () => {
    const { context } = schedule({
      layers: [
        {
          kind: "tone",
          waveform: "sine",
          frequency: { start_hz: 440, end_hz: 440 },
          duration_seconds: 0.5,
          attack_seconds: 0.1,
          peak_gain: 0.3,
        },
      ],
    });

    const [envelope] = context.gains;
    const [start, attack, decay] = envelope!.gain.events;
    expect(start).toMatchObject({ method: "set", time: 10 });
    // Near-silent, not literally zero: exponential ramps cannot reach zero
    expect(start!.value).toBeGreaterThan(0);
    expect(start!.value).toBeLessThan(0.001);
    expect(attack).toEqual({ method: "linear", value: 0.3, time: 10.1 });
    expect(decay).toMatchObject({ method: "exponential", time: 10.5 });
    expect(decay!.value).toBeLessThan(0.001);
  });

  test("a delayed layer starts late and extends the effect's duration", () => {
    const { context, duration } = schedule({
      layers: [
        {
          kind: "tone",
          waveform: "triangle",
          frequency: { start_hz: 260, end_hz: 1100 },
          duration_seconds: 0.3,
          attack_seconds: 0.02,
          peak_gain: 0.28,
        },
        {
          kind: "tone",
          waveform: "sine",
          frequency: { start_hz: 520, end_hz: 2200 },
          delay_seconds: 0.2,
          duration_seconds: 0.3,
          attack_seconds: 0.05,
          peak_gain: 0.12,
        },
      ],
    });

    expect(duration).toBeCloseTo(0.5);
    const [, delayed] = context.oscillators;
    expect(delayed!.startedAt).toBeCloseTo(10.2);
    expect(delayed!.stoppedAt).toBeCloseTo(10.5);
  });

  // Thunder is scheduled ahead, to land its delay after the flash
  test("start_at schedules the effect later on the context's clock, never earlier than now", () => {
    const context = new FakeAudioContext();
    const definition: SoundEffectDefinition = {
      layers: [
        {
          kind: "tone",
          waveform: "sine",
          frequency: { start_hz: 100, end_hz: 50 },
          duration_seconds: 1,
          attack_seconds: 0.1,
          peak_gain: 0.2,
        },
      ],
    };
    scheduleSoundEffect({ context, destination: new FakeAudioNode(), noise_buffer: NOISE_BUFFER, definition, start_at: 12.5 });
    scheduleSoundEffect({ context, destination: new FakeAudioNode(), noise_buffer: NOISE_BUFFER, definition, start_at: 3 });
    expect(context.oscillators[0]!.startedAt).toBeCloseTo(12.5);
    expect(context.oscillators[0]!.stoppedAt).toBeCloseTo(13.5);
    expect(context.oscillators[1]!.startedAt).toBeCloseTo(10);
  });

  test("every registered sound effect schedules cleanly", () => {
    for (const definition of Object.values(SOUND_EFFECTS)) {
      const { context, destination } = schedule(definition);

      // One envelope gain per layer, each feeding the destination
      expect(context.gains).toHaveLength(definition.layers.length);
      for (const envelope of context.gains) {
        expect(envelope.connectedTo).toEqual([destination]);
      }
      // Every source both starts and stops, so nothing plays forever
      for (const source of [...context.oscillators, ...context.bufferSources]) {
        expect(source.startedAt).not.toBeNull();
        expect(source.stoppedAt).not.toBeNull();
        expect(source.stoppedAt!).toBeGreaterThan(source.startedAt!);
      }
    }
  });
});
