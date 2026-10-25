// /gamemode — put a player in a game mode (admin): survival, the ordinary
// way to play, or spectator — flying through everything (jump to rise,
// crouch to sink), unseen by other players, ignored by monsters, touching
// nothing. The server remembers it as they go from world to world, until it
// is switched back or the server restarts.

import type { SetGameModeResponse } from "@lorahworld/common/SocketEvents";
import {
  gameModeIds,
  getGameModeDefinition,
  isGameModeId,
  type GameModeId,
} from "@lorahworld/common/GameModes";
import type { IChatCommandDefinition } from "../ChatCommandDefinition";
import {
  CHAT_COMMAND_ACK_TIMEOUT_MS,
  reportAcknowledgement,
} from "../acknowledged-command";
import { parsePlayerTargetArgument } from "../arguments";

const GAMEMODE_USAGE: string = `/gamemode <${gameModeIds.join("|")}> [player]`;

/** /gamemode's arguments: the mode, then the player (null when the mode is missing or unknown). */
export function parseGameModeArguments(
  args: readonly string[],
): { game_mode: GameModeId; target?: string } | null {
  const [first, ...rest] = args;
  const game_mode: string | undefined = first?.toLowerCase();
  if (game_mode === undefined || !isGameModeId(game_mode)) {
    return null;
  }
  const target: string | undefined = parsePlayerTargetArgument(rest);
  return { game_mode, ...(target === undefined ? {} : { target }) };
}

/** What the chat prints once the server has switched the mode. */
export function describeGameModeSwitch(
  response: Extract<SetGameModeResponse, { ok: true }>,
  self: boolean,
): string {
  const who: string = self ? "You are" : `${response.target.character_name} is`;
  const mode: string = getGameModeDefinition(response.game_mode).display_name;
  if (response.game_mode === response.previous) {
    return `${who} already in ${mode} mode.`;
  }
  return `${who} now in ${mode} mode.`;
}

const gamemode: IChatCommandDefinition = {
  usage: GAMEMODE_USAGE,
  description:
    "Put a player (yourself unless one is named) in a game mode: 'spectator' flies through everything unseen and untouched (jump to rise, crouch to sink); 'survival' plays as normal.",
  aliases: ["gm"],
  adminOnly: true,
  run: (args, { connection, addSystemMessage }): void => {
    const request = parseGameModeArguments(args);
    if (!request) {
      addSystemMessage(
        args[0] === undefined
          ? `Usage: ${GAMEMODE_USAGE}`
          : `'${args[0]}' is not a game mode: expected one of ${gameModeIds.join(", ")}.`,
      );
      return;
    }
    reportAcknowledgement<SetGameModeResponse>(
      connection.setGameMode(request, CHAT_COMMAND_ACK_TIMEOUT_MS),
      addSystemMessage,
      {
        refused: "Could not set the game mode",
        failed: "Setting the game mode failed",
        accepted: (response) => describeGameModeSwitch(response, request.target === undefined),
      },
    );
  },
};

export default gamemode;
