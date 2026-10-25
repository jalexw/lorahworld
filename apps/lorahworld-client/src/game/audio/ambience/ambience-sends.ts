// ambience-sends.ts
//
// Where the ambience's occasional calls play into: a row of fixed stereo
// positions (a bird to the left, a cricket to the right, thunder from the
// side the bolt fell on) and the cave's echo — a dry path plus two delay
// lines bouncing between left and right through a darkening low-pass, so a
// drip rings back off the walls. Built once with the bed, so a call costs
// only its own recipe's nodes. Pure over the structural Web Audio slice.

import type { ILiveAudioContext, ILiveAudioNode, ILivePannerNode } from "../live-audio-api";

/** The stereo positions a call can be placed at, left to right. */
export const AMBIENCE_PAN_POSITIONS = [-0.75, -0.35, 0, 0.35, 0.75] as const satisfies readonly number[];

/** The cave echo's two delays (seconds), how much each bounce carries on, and its tone. */
export const ECHO_LEFT_SECONDS = 0.27 as const satisfies number;
export const ECHO_RIGHT_SECONDS = 0.19 as const satisfies number;
export const ECHO_FEEDBACK = 0.42 as const satisfies number;
export const ECHO_WET = 0.5 as const satisfies number;
export const ECHO_DAMPING_HZ = 2200 as const satisfies number;

export interface IAmbienceSends {
  /** One panner per entry of {@link AMBIENCE_PAN_POSITIONS}. */
  pans: ILivePannerNode[];
  /** Into the cave echo (heard dry too). */
  echo: ILiveAudioNode;
  /** Every node, for disconnecting when the bed is let go. */
  nodes: ILiveAudioNode[];
}

/** The pan slot nearest a stereo position in [-1, 1]. */
export function nearestPanSlot(pan: number): number {
  let best = 0;
  let bestDistance = Infinity;
  for (let i = 0; i < AMBIENCE_PAN_POSITIONS.length; i++) {
    const distance: number = Math.abs(AMBIENCE_PAN_POSITIONS[i]! - pan);
    if (distance < bestDistance) {
      best = i;
      bestDistance = distance;
    }
  }
  return best;
}

export function createAmbienceSends(
  context: ILiveAudioContext,
  destination: ILiveAudioNode,
  now: number,
): IAmbienceSends {
  const nodes: ILiveAudioNode[] = [];
  const pans: ILivePannerNode[] = AMBIENCE_PAN_POSITIONS.map((position) => {
    const panner = context.createStereoPanner();
    panner.pan.setValueAtTime(position, now);
    panner.connect(destination);
    nodes.push(panner);
    return panner;
  });

  const echo = context.createGain();
  echo.connect(destination); // the dry drip
  nodes.push(echo);
  const left = context.createDelay(1);
  const right = context.createDelay(1);
  left.delayTime.setValueAtTime(ECHO_LEFT_SECONDS, now);
  right.delayTime.setValueAtTime(ECHO_RIGHT_SECONDS, now);
  echo.connect(left);
  nodes.push(left, right);
  // Each line feeds the other through a damping low-pass: a ping-pong that dies away
  for (const [from, to] of [
    [left, right],
    [right, left],
  ] as const) {
    const damping = context.createBiquadFilter();
    damping.type = "lowpass";
    damping.frequency.setValueAtTime(ECHO_DAMPING_HZ, now);
    const feedback = context.createGain();
    feedback.gain.setValueAtTime(ECHO_FEEDBACK, now);
    from.connect(damping);
    damping.connect(feedback);
    feedback.connect(to);
    nodes.push(damping, feedback);
  }
  // Each line heard from its own side
  for (const [line, slot] of [
    [left, 0],
    [right, AMBIENCE_PAN_POSITIONS.length - 1],
  ] as const) {
    const wet = context.createGain();
    wet.gain.setValueAtTime(ECHO_WET, now);
    line.connect(wet);
    wet.connect(pans[slot]!);
    nodes.push(wet);
  }
  return { pans, echo, nodes };
}
