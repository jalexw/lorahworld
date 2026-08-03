/**
 * Which flavour of the character editor is mounted.
 *
 * - `online` (`/game/character-editor`): edits the character the player picked
 *   in the lobby, and can persist the appearance back to the game server.
 * - `offline` (`/offline-character-appearance-editor`): a standalone sandbox
 *   with no game server connection. It always starts from the default
 *   appearance and never reads or writes the saved character/appearance
 *   stores — appearances leave the editor as exported JSON only.
 */
export const characterEditorModes = ["online", "offline"] as const;

export type CharacterEditorMode = (typeof characterEditorModes)[number];

export default CharacterEditorMode;
