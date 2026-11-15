// offline-game-settings.ts
//
// What an offline game is started with — pure helpers, so they are tested
// without a browser. Nothing of the world itself is kept between sessions
// (the local game server holds everything in memory); these few choices are,
// so the next session does not ask again.

import type { PlayerAppearanceDefinition } from "@lorahworld/common/player";
import type { GameServerConnectionSettingsFormData } from "@/lib/GameServerConnectionSettings";

export interface OfflineGameSettings {
  /** The character's name, as typed. */
  name: string;
  /** The character's look; null for the default look. */
  appearance: PlayerAppearanceDefinition | null;
  /** Whether the session starts in the tutorial world. */
  tutorial: boolean;
}

export const DEFAULT_OFFLINE_GAME_SETTINGS: OfflineGameSettings = {
  name: "",
  appearance: null,
  tutorial: true,
};

/**
 * What the offline "server" is called wherever the game shows a server's
 * address. Never fetched: the server is a Web Worker of the page.
 */
export const OFFLINE_GAME_SERVER_URL = "offline://this-device" as const satisfies string;

/** The connection settings the game reads while it is played offline. */
export function offlineConnectionSettings(
  uid: string,
  debug: boolean = false,
): GameServerConnectionSettingsFormData {
  return {
    game_server_url: OFFLINE_GAME_SERVER_URL,
    uid,
    debug,
    remember_password: false,
  };
}
