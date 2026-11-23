// particle-streams.ts
//
// Bursts spread out over time rather than dealt at once — a wildfire's
// flames for all six seconds it burns, a breath's flame for the moment it
// roars: each stream remembers its burst, its effect and how far through
// its span it is, and every frame deals the share of its particles that
// has come due. Pure: the streams and the pools in, particles out.

import {
  emitParticleBurst,
  type IParticleBurst,
  type IParticleEmitContext,
  type TParticlePools,
} from "./particle-bursts";

export interface IParticleStream {
  readonly burst: IParticleBurst;
  readonly context: IParticleEmitContext;
  /** Seconds it deals its particles over. */
  readonly duration: number;
  elapsed: number;
  /** Particles dealt so far. */
  emitted: number;
}

/** The most streams flowing at once; the oldest give way beyond it. */
export const MAX_PARTICLE_STREAMS = 48;

/**
 * Start `burst` for the effect in `context`: dealt at once when it has no
 * span (returns null), or as a stream over its span — the effect's own
 * `effect_seconds` for `"effect"`.
 */
export function startParticleBurst(
  pools: TParticlePools,
  streams: IParticleStream[],
  burst: IParticleBurst,
  context: IParticleEmitContext,
  effect_seconds: number,
): IParticleStream | null {
  const span: number = burst.over_seconds === "effect" ? effect_seconds : (burst.over_seconds ?? 0);
  if (!(span > 0)) {
    emitParticleBurst(pools, burst, context);
    return null;
  }
  const stream: IParticleStream = { burst, context, duration: span, elapsed: 0, emitted: 0 };
  streams.push(stream);
  if (streams.length > MAX_PARTICLE_STREAMS) {
    streams.splice(0, streams.length - MAX_PARTICLE_STREAMS);
  }
  return stream;
}

/** Move every stream on by `dt`, dealing what has come due; drop the ones run dry. */
export function stepParticleStreams(pools: TParticlePools, streams: IParticleStream[], dt: number): void {
  let write = 0;
  for (let read = 0; read < streams.length; read++) {
    const stream: IParticleStream = streams[read]!;
    stream.elapsed = Math.min(stream.duration, stream.elapsed + Math.max(0, dt));
    const due: number = Math.floor((stream.burst.count * stream.elapsed) / stream.duration);
    if (due > stream.emitted) {
      emitParticleBurst(pools, stream.burst, stream.context, due - stream.emitted);
      stream.emitted = due;
    }
    if (stream.elapsed < stream.duration) {
      streams[write++] = stream;
    }
  }
  streams.length = write;
}
