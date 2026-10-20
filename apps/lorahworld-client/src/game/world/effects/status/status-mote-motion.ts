// status-mote-motion.ts
//
// Where each mote of a status effect is, as a pure function of its index,
// the time and the body it moves round — circling it, rising off it,
// drifting down round it, or racing round its feet — so a swarm is a few
// numbers per mote per frame and the same on every client.

import type { MoteMotion } from "./status-effect-visuals";
import { loopPhase, loopSwell } from "../shared/effect-timeline";

/** The body the motes move round: how tall, and how wide round its middle. */
export interface IStatusVisualBody {
  readonly height: number;
  readonly radius: number;
}

/** One mote's place, how big it is (0..1 of its size) and which way it faces round the body. */
export interface IMoteSample {
  x: number;
  y: number;
  z: number;
  scale: number;
  /** The angle round the body it is at (for turning a streak along its path). */
  heading: number;
}

export function createMoteSample(): IMoteSample {
  return { x: 0, y: 0, z: 0, scale: 0, heading: 0 };
}

/**
 * Writes mote `index` of `count`'s place at `t_seconds` into `out` (so the
 * frame loop allocates nothing) and returns it.
 */
export function sampleMote(
  motion: MoteMotion,
  index: number,
  count: number,
  t_seconds: number,
  speed: number,
  body: IStatusVisualBody,
  out: IMoteSample = createMoteSample(),
): IMoteSample {
  const share: number = count > 0 ? index / count : 0;
  const spread: number = share * Math.PI * 2;
  switch (motion) {
    case "orbit": {
      const angle: number = spread + t_seconds * speed * Math.PI * 2;
      const radius: number = body.radius * 1.35;
      out.x = Math.cos(angle) * radius;
      out.z = Math.sin(angle) * radius;
      // Each at its own height, bobbing gently
      out.y = body.height * (0.3 + 0.5 * ((index * 0.618) % 1)) + Math.sin(t_seconds * 2 + spread) * 0.08;
      out.scale = 1;
      out.heading = angle;
      return out;
    }
    case "rise":
    case "fall": {
      const phase: number = loopPhase(t_seconds, 1 / Math.max(0.01, speed), share);
      const along: number = motion === "rise" ? phase : 1 - phase;
      const angle: number = spread * 1.7 + phase * Math.PI * (motion === "fall" ? 1.5 : 0.8);
      const radius: number = body.radius * (motion === "fall" ? 1.4 : 1.1);
      out.x = Math.cos(angle) * radius;
      out.z = Math.sin(angle) * radius;
      out.y = 0.1 + along * (body.height + 0.25);
      out.scale = loopSwell(phase);
      out.heading = angle;
      return out;
    }
    case "swirl_feet": {
      const angle: number = spread + t_seconds * speed * Math.PI * 2;
      const radius: number = body.radius * (1.2 + 0.25 * Math.sin(t_seconds * 3 + spread));
      out.x = Math.cos(angle) * radius;
      out.z = Math.sin(angle) * radius;
      out.y = 0.08 + 0.18 * ((index * 0.37) % 1);
      out.scale = 0.6 + 0.4 * Math.abs(Math.sin(t_seconds * 4 + spread));
      out.heading = angle;
      return out;
    }
  }
}
