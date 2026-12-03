// registry.ts
//
// Every chat command, by name. Adding a command is adding its module under
// commands/ and an entry here: /help lists it from its usage and
// description, and runChatCommand resolves it (and its aliases) by name.

import type { IChatCommandDefinition } from "./ChatCommandDefinition";
import { listChatCommandHelp } from "./help-entries";
import { createHelpChatCommand } from "./commands/help";
import announce from "./commands/announce";
import clear from "./commands/clear";
import exit from "./commands/exit";
import god from "./commands/god";
import gamemode from "./commands/gamemode";
import loadout from "./commands/loadout";
import heal from "./commands/heal";
import item from "./commands/item";
import mobs from "./commands/mobs";
import perf from "./commands/perf";
import ondeath from "./commands/ondeath";
import dungeonportals from "./commands/dungeonportals";
import building from "./commands/building";
import pvp from "./commands/pvp";
import rift from "./commands/rift";
import ping from "./commands/ping";
import msg from "./commands/msg";
import reply from "./commands/reply";
import party from "./commands/party";
import invite from "./commands/invite";
import p from "./commands/p";
import emote, { createEmoteShortcutCommands } from "./commands/emote";
import portal from "./commands/portal";
import suicide from "./commands/suicide";
import time from "./commands/time";
import weather from "./commands/weather";
import world from "./commands/world";
import worlds from "./commands/worlds";
import xp from "./commands/xp";

export const CHAT_COMMANDS: Readonly<Record<string, IChatCommandDefinition>> = {
  help: createHelpChatCommand(() => listChatCommandHelp(CHAT_COMMANDS)),
  clear,
  ping,
  // Whispers: one player to another
  msg,
  r: reply,
  // Parties: forming and running one (/party, /invite), and its channel (/p)
  party,
  invite,
  p,
  // Emotes: /emote <name>, and each emote as its own command (/wave…)
  emote,
  ...createEmoteShortcutCommands(),
  suicide,
  exit,
  portal,
  // Admin only: the server refuses these for everyone else, and /help marks
  // them.
  time,
  weather,
  mobs,
  ondeath,
  dungeonportals,
  building,
  pvp,
  rift,
  world,
  worlds,
  heal,
  item,
  xp,
  loadout,
  god,
  gamemode,
  announce,
  perf,
};

/**
 * Every name a command answers to (its own and its aliases) → the command.
 * An alias colliding with a command name is a programming error.
 */
export function indexChatCommandsByName(
  commands: Readonly<Record<string, IChatCommandDefinition>>,
): ReadonlyMap<string, IChatCommandDefinition> {
  const byName = new Map<string, IChatCommandDefinition>();
  for (const [name, command] of Object.entries(commands)) {
    for (const alias of [name, ...(command.aliases ?? [])]) {
      if (byName.has(alias)) {
        throw new Error(`Chat command name '/${alias}' is registered twice!`);
      }
      byName.set(alias, command);
    }
  }
  return byName;
}

export const CHAT_COMMANDS_BY_NAME: ReadonlyMap<string, IChatCommandDefinition> =
  indexChatCommandsByName(CHAT_COMMANDS);
