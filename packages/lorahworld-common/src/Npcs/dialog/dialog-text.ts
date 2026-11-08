// dialog-text.ts
//
// A dialog line as the player reads it: `{name}` filled with their
// character's name. Pure.

const NAME_PLACEHOLDER = /\{name\}/g;

/** A line with the player's name in it (a stranger's "traveller" when it is not known). */
export function fillDialogText(text: string, player_name: string | null | undefined): string {
  const name: string = player_name && player_name.trim().length > 0 ? player_name.trim() : "traveller";
  return text.replace(NAME_PLACEHOLDER, name);
}
