// emote-wiki-stats.ts
//
// What the Social page says of each emote, read off the emote registry
// (pure): how to call it, how it plays, and what onlookers read.

import { listEmotes, type EmoteDefinition, type EmoteId } from "@lorahworld/common/Emotes";
import { EMOTE_CHAT_RANGE } from "@/game/emotes/emote-chat";
import type { WikiStat } from "./wiki-stat-list";
import type { IWikiLink } from "./farming-wiki-links";
import { inPageWikiHref } from "./wiki-contents";

/** Anchor id for an emote's entry on the Social page: `emote-wave`. */
export function emoteWikiAnchorId(emote_id: EmoteId): string {
  return `emote-${emote_id}`;
}

/** Every emote, in the emote menu's order (its number key is its place, from 1). */
export function listEmoteWikiEntries(): readonly EmoteDefinition[] {
  return listEmotes();
}

/** An emote's chip in the page's contents card. */
export function emoteContentsLink(emote: EmoteDefinition): IWikiLink {
  return { href: inPageWikiHref(emoteWikiAnchorId(emote.id)), label: emote.display_name };
}

/** The stats the wiki shows for an emote. */
export function buildEmoteWikiStats(emote: EmoteDefinition): WikiStat[] {
  const menu_key: number = listEmotes().findIndex((entry) => entry.id === emote.id) + 1;
  const stats: WikiStat[] = [
    {
      label: "Command",
      value: `/${emote.id}`,
      hint: `Or /emote ${emote.id}, or ${menu_key} in the emote menu (G)`,
    },
    {
      label: "Plays",
      value: emote.playback === "once" ? "Once through" : "Over and over, until you move off",
    },
    {
      label: "On the move",
      value: emote.upper_body ? "Yes — arms and head only" : "No — walking, jumping or crouching ends it",
    },
    {
      label: "In the chat",
      value: `* <you> ${emote.chat_action}`,
      hint: `For everyone within ${EMOTE_CHAT_RANGE} blocks of you`,
    },
  ];
  if (emote.aliases.length > 0) {
    stats.push({
      label: "Also called",
      value: emote.aliases.map((alias) => `/emote ${alias}`).join(", "),
    });
  }
  return stats;
}
