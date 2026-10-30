import {
  CHAT_COMMANDS,
  listChatCommandHelp,
  type IChatCommandHelpEntry,
} from "@/game/chat/chat-commands";
import type { WikiStat } from "./wiki-stat-list";
import type { IWikiLink } from "./farming-wiki-links";
import { inPageWikiHref, wikiSectionAnchorId, type IWikiSection } from "./wiki-contents";

/** Anchor id for a chat command's entry, so other pages can link to it. */
export function chatCommandWikiAnchorId(name: string): string {
  return `chat-command-${name}`;
}

/**
 * Every registered chat command, read out of the client's command registry
 * exactly as /help lists them (alphabetical), so a newly registered command
 * documents itself here too.
 */
export function listChatCommandWikiEntries(): IChatCommandHelpEntry[] {
  return listChatCommandHelp(CHAT_COMMANDS);
}

export interface IChatCommandWikiSections {
  /** Commands any player may run. */
  everyone: IChatCommandHelpEntry[];
  /** Commands the server refuses for anyone but an admin. */
  admins: IChatCommandHelpEntry[];
}

/** Split commands into the wiki's two sections, keeping their order. */
export function groupChatCommandsByAudience(
  entries: readonly IChatCommandHelpEntry[],
): IChatCommandWikiSections {
  return {
    everyone: entries.filter((entry) => !entry.adminOnly),
    admins: entries.filter((entry) => entry.adminOnly),
  };
}

export type ChatCommandAudience = keyof IChatCommandWikiSections;

const CHAT_COMMAND_AUDIENCE_TITLES: Record<ChatCommandAudience, string> = {
  everyone: "For everyone",
  admins: "For admins",
};

/** Anchor id of an audience's section on the chat commands page: `chat-commands-admins`. */
export function chatCommandAudienceWikiAnchorId(audience: ChatCommandAudience): string {
  return wikiSectionAnchorId("chat-commands", audience);
}

/** The chat commands page's two sections, everyone's commands first. */
export function listChatCommandWikiSections(
  entries: readonly IChatCommandHelpEntry[],
): (IWikiSection<IChatCommandHelpEntry> & { audience: ChatCommandAudience })[] {
  const grouped: IChatCommandWikiSections = groupChatCommandsByAudience(entries);
  return (["everyone", "admins"] as const).map((audience) => ({
    audience,
    anchor_id: chatCommandAudienceWikiAnchorId(audience),
    title: CHAT_COMMAND_AUDIENCE_TITLES[audience],
    entries: grouped[audience],
  }));
}

/** A command's chip in the chat commands page's own index: "/weather". */
export function chatCommandContentsLink(entry: IChatCommandHelpEntry): IWikiLink {
  return { href: inPageWikiHref(chatCommandWikiAnchorId(entry.name)), label: `/${entry.name}` };
}

/** The full invocation, as typed: "/item <item> [quantity] [player]". */
export function formatChatCommandUsage(entry: IChatCommandHelpEntry): string {
  return entry.arguments ? `/${entry.name} ${entry.arguments}` : `/${entry.name}`;
}

export interface IChatCommandArgumentCounts {
  /** `<…>` groups: must be given. */
  required: number;
  /** `[…]` groups: may be left out. */
  optional: number;
}

/**
 * How many arguments a command's usage names. The choices inside one
 * `<a|b|c>` are one argument.
 */
export function countChatCommandArguments(
  entry: IChatCommandHelpEntry,
): IChatCommandArgumentCounts {
  return {
    required: entry.arguments.match(/<[^>]*>/g)?.length ?? 0,
    optional: entry.arguments.match(/\[[^\]]*\]/g)?.length ?? 0,
  };
}

/** "1 required, 2 optional", "1 optional", or "None". */
export function describeChatCommandArguments(
  entry: IChatCommandHelpEntry,
): string {
  const { required, optional } = countChatCommandArguments(entry);
  const parts: string[] = [];
  if (required > 0) {
    parts.push(`${required} required`);
  }
  if (optional > 0) {
    parts.push(`${optional} optional`);
  }
  return parts.length > 0 ? parts.join(", ") : "None";
}

/** The stats the wiki shows for a chat command. */
export function buildChatCommandWikiStats(
  entry: IChatCommandHelpEntry,
): WikiStat[] {
  const stats: WikiStat[] = [
    entry.adminOnly
      ? {
          label: "Who can run it",
          value: "Admins",
          hint: "The server refuses anyone else, and the refusal is printed in their chat",
        }
      : { label: "Who can run it", value: "Everyone" },
    { label: "Arguments", value: describeChatCommandArguments(entry) },
  ];
  if (entry.aliases.length > 0) {
    stats.push({
      label: "Also runs as",
      value: entry.aliases.map((alias) => `/${alias}`).join(", "),
      hint: "Other names for the same command",
    });
  }
  return stats;
}
