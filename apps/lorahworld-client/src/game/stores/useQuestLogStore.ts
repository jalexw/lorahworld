"use client";

// useQuestLogStore.ts
//
// The local player's quest log as the server last announced it
// (`questLog`, see @lorahworld/common/Quests): the quests taken on, with
// their counted progress, and the quests handed in. Cleared with the other
// world-scoped stores; the next world's join sends it again.

import { create } from "zustand";
import { EMPTY_QUEST_LOG, type IQuestLog } from "@lorahworld/common/Quests";

export interface QuestLogStore {
  log: IQuestLog;
  /** Whether the server has sent it since the world was joined. */
  synced: boolean;
  setLog: (log: IQuestLog) => void;
  clearLog: () => void;
}

export const useQuestLogStore = create<QuestLogStore>()((set) => ({
  log: EMPTY_QUEST_LOG,
  synced: false,
  setLog: (log: IQuestLog): void => set({ log, synced: true }),
  clearLog: (): void => set({ log: EMPTY_QUEST_LOG, synced: false }),
}));

export default useQuestLogStore;
