"use client";

import { createContext } from "react";

/**
 * Where a held bow's string and aim come from, read every frame by the bow
 * model. Provided around the local player's third-person rig and the
 * first-person view model (from `useLocalPlayerBowStore`); absent — a bow
 * at rest with no arrow — everywhere else: other players' hands, the
 * character editor, a bow lying on the ground.
 */
export interface IHeldBowDrawSource {
  /** How far back the string is this frame, 0 (braced) to 1 (full draw). */
  getPull: () => number;
  /** Whether an arrow sits on the string. */
  isNocked: () => boolean;
  /**
   * How far the bow turns upright into the aim, 0 to 1: the third-person
   * rig's hand carries the bow at whatever angle its arm is at, so the model
   * rights itself in the character's frame while aimed. The first-person
   * view holds the bow upright already (0).
   */
  getAimWeight: () => number;
  /**
   * Skin colour of a fist drawn on the string: the first-person view has no
   * second hand of its own (the third-person rig's left hand does the job).
   */
  drawHandColor?: string;
}

const HeldBowDrawContext = createContext<IHeldBowDrawSource | null>(null);

export default HeldBowDrawContext;
