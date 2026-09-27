// help-entries.ts
//
// What /help prints: one row per registered command, derived from the
// registry so a command documents itself by being registered.

import type { IChatCommandDefinition } from "./ChatCommandDefinition";

export interface IChatCommandHelpEntry {
  /** Command name without the slash ("time"). */
  name: string;
  /** Everything after the name in its usage ("<noon|…> [world]"), or "". */
  arguments: string;
  description: string;
  /** Other names that run it, without slashes. */
  aliases: readonly string[];
  /** Whether only admins may run it. */
  adminOnly: boolean;
}

/**
 * The arguments part of a usage string: what follows "/name". A usage that
 * does not start with its own command name is a registration mistake.
 */
export function usageArguments(name: string, usage: string): string {
  const prefix: string = `/${name}`;
  if (usage !== prefix && !usage.startsWith(`${prefix} `)) {
    throw new Error(
      `Chat command '/${name}' has a usage that does not start with its name: '${usage}'`,
    );
  }
  return usage.slice(prefix.length).trim();
}

/** The /help rows for a registry, alphabetical by command name. */
export function listChatCommandHelp(
  commands: Readonly<Record<string, IChatCommandDefinition>>,
): IChatCommandHelpEntry[] {
  return Object.entries(commands)
    .sort(([a], [b]) => a.localeCompare(b))
    .map(
      ([name, command]): IChatCommandHelpEntry => ({
        name,
        arguments: usageArguments(name, command.usage),
        description: command.description,
        aliases: command.aliases ?? [],
        adminOnly: command.adminOnly ?? false,
      }),
    );
}

/**
 * The rows /help shows one player: everything for an admin, and only the
 * commands anyone may run for everyone else, so players are not handed a
 * list of commands the server will refuse them. (The wiki lists them all.)
 */
export function filterChatCommandHelpForViewer(
  entries: readonly IChatCommandHelpEntry[],
  isAdmin: boolean,
): IChatCommandHelpEntry[] {
  return entries.filter((entry) => isAdmin || !entry.adminOnly);
}
