// /god — switch god mode on or off for a player (admin): while it is on
// nothing hurts them — not monsters, arrows, spells or other players. Left
// without on/off it toggles. The server remembers it as they go from world
// to world, until it is switched off or the server restarts.

import type { SetGodModeResponse } from "@lorahworld/common/SocketEvents";
import type { IChatCommandDefinition } from "../ChatCommandDefinition";
import {
  CHAT_COMMAND_ACK_TIMEOUT_MS,
  reportAcknowledgement,
} from "../acknowledged-command";
import { parsePlayerTargetArgument } from "../arguments";

const SWITCHES: Readonly<Record<string, boolean>> = { on: true, off: false };

/** /god's arguments: an optional leading on/off, then the player. */
export function parseGodModeArguments(args: readonly string[]): {
  enabled?: boolean;
  target?: string;
} {
  const [first, ...rest] = args;
  const enabled: boolean | undefined =
    first === undefined ? undefined : SWITCHES[first.toLowerCase()];
  const target: string | undefined = parsePlayerTargetArgument(
    enabled === undefined ? args : rest,
  );
  return {
    ...(enabled === undefined ? {} : { enabled }),
    ...(target === undefined ? {} : { target }),
  };
}

const god: IChatCommandDefinition = {
  usage: "/god [on|off] [player]",
  description:
    "Switch god mode — nothing can hurt them — on or off for a player (yourself unless one is named; toggles without on/off).",
  adminOnly: true,
  run: (args, { connection, addSystemMessage }): void => {
    const request = parseGodModeArguments(args);
    reportAcknowledgement<SetGodModeResponse>(
      connection.setGodMode(request, CHAT_COMMAND_ACK_TIMEOUT_MS),
      addSystemMessage,
      {
        refused: "Could not set god mode",
        failed: "Setting god mode failed",
        accepted: (response) => {
          const who: string =
            request.target === undefined ? "you" : response.target.character_name;
          return response.enabled
            ? `God mode on for ${who}: nothing can hurt ${request.target === undefined ? "you" : "them"}.`
            : `God mode off for ${who}.`;
        },
      },
    );
  },
};

export default god;
