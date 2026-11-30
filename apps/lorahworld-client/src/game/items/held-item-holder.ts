"use client";

import { createContext } from "react";

/**
 * Whose hand a held item model is in, and which view draws it: a
 * character's rig in the world (`world`) or the local player's
 * first-person view model (`first_person`). Provided round the players'
 * rigs and the view model; absent everywhere else (the character editor,
 * an item lying on the ground, a mob's hand). The fishing rod reads it to
 * say where its tip is, for the line drawn to its float.
 */
export interface IHeldItemHolder {
  uid: string;
  view: "world" | "first_person";
}

const HeldItemHolderContext = createContext<IHeldItemHolder | null>(null);

export default HeldItemHolderContext;
