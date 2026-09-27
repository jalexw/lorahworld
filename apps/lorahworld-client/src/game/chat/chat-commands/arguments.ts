// arguments.ts
//
// Parsers for the argument kinds several chat commands share. Each checks
// shape only; whether a world exists or a player is online is the server's
// call.

import { z } from "zod";
import { GIVE_ITEM_MAX_QUANTITY } from "@lorahworld/common/SocketEvents";
import {
  createWorldIdSchema,
  type WorldId,
} from "@lorahworld/common/WorldDefinition";
import {
  MIDNIGHT_PHASE,
  NOON_PHASE,
  SUNRISE_PHASE,
  SUNSET_PHASE,
} from "@lorahworld/common/WorldTime";

const worldIdSchema = createWorldIdSchema(z);

/**
 * Validate a world id argument locally (length/shape only). Returns null
 * with a message printed when it cannot possibly be a world id.
 */
export function parseWorldIdArgument(
  arg: string,
  addSystemMessage: (text: string) => void,
): WorldId | null {
  const parsed = worldIdSchema.safeParse(arg);
  if (!parsed.success) {
    addSystemMessage(`'${arg}' is not a valid world id.`);
    return null;
  }
  return parsed.data;
}

/**
 * Times of day /time accepts by name instead of a raw daylight cycle value, so
 * an admin does not have to remember that midnight is 0.75.
 */
export const NAMED_TIMES_OF_DAY: Readonly<Record<string, number>> = {
  sunrise: SUNRISE_PHASE,
  dawn: SUNRISE_PHASE,
  noon: NOON_PHASE,
  midday: NOON_PHASE,
  day: NOON_PHASE,
  sunset: SUNSET_PHASE,
  dusk: SUNSET_PHASE,
  midnight: MIDNIGHT_PHASE,
  night: MIDNIGHT_PHASE,
};

/**
 * Resolve /time's first argument: either a named time of day or a daylight
 * cycle value in [0, 1]. Returns null when it is neither.
 */
export function parseDaylightCycleArgument(arg: string): number | null {
  const trimmed: string = arg.trim();
  if (!trimmed) {
    return null;
  }
  const named: number | undefined = NAMED_TIMES_OF_DAY[trimmed.toLowerCase()];
  if (typeof named === "number") {
    return named;
  }
  // Number("") is 0, hence the blank guard above.
  const parsed: number = Number(trimmed);
  if (!Number.isFinite(parsed) || parsed < 0 || parsed > 1) {
    return null;
  }
  return parsed;
}

/**
 * The player a command acts on, from its trailing arguments: character names
 * may contain spaces, so everything left is one name. Empty means "me".
 */
export function parsePlayerTargetArgument(
  args: readonly string[],
): string | undefined {
  const target: string = args.join(" ").trim();
  return target ? target : undefined;
}

export type TGiveItemArguments =
  | { ok: true; quantity?: number; target?: string }
  | { ok: false; error: string };

/**
 * Parse what follows /item's item id: an optional leading count, then the
 * rest as the player to give to. A player whose character name is all
 * digits can still be named by uid.
 */
export function parseGiveItemArguments(
  args: readonly string[],
): TGiveItemArguments {
  const [first, ...rest] = args;
  if (first === undefined) {
    return { ok: true };
  }
  if (!/^\d+$/.test(first)) {
    return { ok: true, target: parsePlayerTargetArgument(args) };
  }
  const quantity: number = Number(first);
  if (quantity < 1 || quantity > GIVE_ITEM_MAX_QUANTITY) {
    return {
      ok: false,
      error: `The quantity must be between 1 and ${GIVE_ITEM_MAX_QUANTITY}.`,
    };
  }
  const target: string | undefined = parsePlayerTargetArgument(rest);
  return { ok: true, quantity, ...(target === undefined ? {} : { target }) };
}
