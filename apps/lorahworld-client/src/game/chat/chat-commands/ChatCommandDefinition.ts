// ChatCommandDefinition.ts
//
// The shape of one chat command and of the context it runs with. Each
// command lives in its own module under commands/ and is registered in
// registry.ts.

import type GameServerConnection from "@/lib/GameServerConnection";
import type { IChatCommandHelpEntry } from "./help-entries";

export interface IChatCommandContext {
  connection: GameServerConnection;
  /** The local player's uid, for requests the wire schema stamps it on. */
  uid: string;
  /**
   * Whether the server's player list marks the local player as an admin
   * (false while unknown). Only decides what /help shows; the server still
   * refuses admin commands from anyone it does not list as an admin.
   */
  isAdmin: boolean;
  /** Print a line only the local player sees (e.g. a command's result). */
  addSystemMessage: (text: string) => void;
  /** Print the command reference table (the `/help` command). */
  addCommandHelp: (commands: readonly IChatCommandHelpEntry[]) => void;
  /** Empty the local chat history (the `/clear` command). */
  clearHistory: () => void;
  /**
   * Close the connection to the game server and leave the game (the
   * `/exit` command). The server treats the dropped socket like a
   * `playerLeave`, so nothing is sent first.
   */
  disconnect: () => void;
}

export type ChatCommandRunner = (
  args: readonly string[],
  context: IChatCommandContext,
) => void;

export interface IChatCommandDefinition {
  /** Invocation signature ("/time <noon|…> [world]"), shown by /help. */
  usage: string;
  /** One-line summary of what the command does, shown by /help. */
  description: string;
  /** Other names (without the slash) that run this same command. */
  aliases?: readonly string[];
  /**
   * Whether only admins may run it. The server is what enforces this (and
   * its refusal is printed like any other result); the flag decides whether
   * /help lists the command for the local player (admins see it, badged)
   * and how the wiki groups it.
   */
  adminOnly?: boolean;
  run: ChatCommandRunner;
}
