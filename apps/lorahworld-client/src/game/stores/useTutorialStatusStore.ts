"use client";

// useTutorialStatusStore.ts
//
// This client's place in the tutorial, as the server last announced it
// (`tutorialStatus`: sent on arrival in the tutorial world and whenever a
// step is finished or a training dummy knocked down towards one). Null
// outside the tutorial — and cleared with the other world-scoped stores on
// every world session boundary, so stepping out through the rift takes the
// panel down.

import { create } from "zustand";
import type { AnnounceTutorialStatusEvent } from "@lorahworld/common/SocketEvents";

export interface TutorialStatusStore {
  status: AnnounceTutorialStatusEvent | null;
  setTutorialStatus: (status: AnnounceTutorialStatusEvent) => void;
  clearTutorialStatus: () => void;
}

export const useTutorialStatusStore = create<TutorialStatusStore>()((set) => ({
  status: null,
  setTutorialStatus: (status: AnnounceTutorialStatusEvent): void => set({ status }),
  clearTutorialStatus: (): void => set({ status: null }),
}));

export default useTutorialStatusStore;
