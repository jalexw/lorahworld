// EmoteId.ts
//
// Every emote a character can perform: a wave, a bow, a dance… — played on
// their rig for everyone in the world to see (see `EmoteDefinition.ts`).
// Adding one is an id here and a definition in `emotes/`; the wire, the
// chat's commands, the emote menu and the wiki walk the registry, and the
// client's per-emote tables (its clip, its icon) are typed by this id, so a
// new emote that has no clip does not compile. Ids are sent to clients,
// never persisted. The order is the emote menu's.

import type { z as zod } from "zod";

export const emoteIds = [
  "wave",
  "bow",
  "cheer",
  "clap",
  "point",
  "shrug",
  "dance",
  "sit",
] as const satisfies readonly string[];

export type EmoteId = (typeof emoteIds)[number];

export function isEmoteId(value: unknown): value is EmoteId {
  return (
    typeof value === "string" &&
    (emoteIds as readonly string[]).includes(value)
  );
}

export function createEmoteIdSchema(z: typeof zod) {
  return z.enum(emoteIds);
}
