import { create } from "zustand";

/**
 * Whether the server considers the active user an admin, for the whole
 * connection: filled once by `GameServerAdminStatusWatcher` (mounted with the
 * connection) from the server player list, so the dashboard's admin links and
 * the chat's /help read one answer instead of each asking the server. Null
 * until the list arrives. Display-only: privileged commands are gated
 * server-side regardless.
 */
export interface IActiveUserAdminStore {
  isAdmin: boolean | null;
  setIsAdmin: (isAdmin: boolean | null) => void;
}

const useActiveUserAdminStore = create<IActiveUserAdminStore>((set) => ({
  isAdmin: null,
  setIsAdmin: (isAdmin: boolean | null) => set({ isAdmin }),
}));

export default useActiveUserAdminStore;
