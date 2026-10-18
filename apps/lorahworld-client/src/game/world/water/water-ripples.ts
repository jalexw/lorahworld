// water-ripples.ts
//
// Rings spreading over the water from wherever something broke its
// surface — a body plunging in, a wader's steps. A small ring buffer the
// splashes push into; the water shader draws the live ones as expanding
// circles of foam. Pure.

/** How many ripples the water shader draws at once (the oldest give way). */
export const MAX_WATER_RIPPLES = 12 as const satisfies number;

/** How long a ripple spreads before it has faded away. */
export const WATER_RIPPLE_LIFETIME_SECONDS = 1.8 as const satisfies number;

/** How fast a ripple's ring spreads, world units per second. */
export const WATER_RIPPLE_SPEED = 1.6 as const satisfies number;

export interface IWaterRipple {
  x: number;
  z: number;
  /** When it started, on the water's clock (seconds). */
  start: number;
  /** How bold its ring is, 0..1. */
  strength: number;
}

export interface IWaterRippleBuffer {
  ripples: IWaterRipple[];
  /** Where the next ripple goes once the buffer is full. */
  next: number;
}

export function createWaterRippleBuffer(): IWaterRippleBuffer {
  return { ripples: [], next: 0 };
}

/** Add a ripple, in place of the oldest once the buffer is full. */
export function pushWaterRipple(buffer: IWaterRippleBuffer, ripple: IWaterRipple): void {
  if (buffer.ripples.length < MAX_WATER_RIPPLES) {
    buffer.ripples.push(ripple);
    return;
  }
  buffer.ripples[buffer.next] = ripple;
  buffer.next = (buffer.next + 1) % MAX_WATER_RIPPLES;
}

/**
 * The shader's ripple uniform: (x, z, start, strength) per slot, a slot
 * whose ripple has faded (or was never used) zeroed so the shader skips it.
 */
export function writeWaterRippleUniform(
  buffer: IWaterRippleBuffer,
  now: number,
  out: Float32Array,
): void {
  out.fill(0);
  buffer.ripples.forEach((ripple, slot) => {
    if (now - ripple.start > WATER_RIPPLE_LIFETIME_SECONDS || now < ripple.start) {
      return;
    }
    out.set([ripple.x, ripple.z, ripple.start, ripple.strength], slot * 4);
  });
}
