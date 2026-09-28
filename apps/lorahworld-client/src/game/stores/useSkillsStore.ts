"use client";

import { create } from "zustand";
import type { PlayerSkills } from "@lorahworld/common/SkillTrees";

export interface ISkillsStore {
  /**
   * The local player's skill tree progress as the server last announced it
   * (`skillsUpdated`, sent on joining and on every change). Server-
   * authoritative like the inventory: the skills dialog only ever renders
   * this and asks the server for changes.
   */
  skills: PlayerSkills;
  /** Whether a snapshot has arrived since joining the current world. */
  synced: boolean;
  setSkills: (skills: PlayerSkills) => void;
  /** Forget the progress (leaving or swapping worlds). */
  clearSkills: () => void;
}

export const useSkillsStore = create<ISkillsStore>((set) => ({
  skills: {},
  synced: false,
  setSkills: (skills: PlayerSkills): void => set({ skills, synced: true }),
  clearSkills: (): void => set({ skills: {}, synced: false }),
}));

export default useSkillsStore;
