// parties.ts
//
// Which party each player in the world is in (see @/Parties). The server's
// main thread keeps the parties, which span worlds; a world only hears its
// own players' — on their join (`WorldJoinRequest.party_id`) and whenever
// one joins or leaves a party (the `setPlayerParty` command) — and forgets
// a player's as they leave. It reads it wherever party members are kinder
// to each other than to strangers: auras and party heals reach the
// caster's party alone (spell-buff-effects.ts), party members cannot wound
// each other even where PvP is on (apply-set-pvp.ts, and the melee and
// projectile target lists), and a kill counts toward the quests of the
// killer's party members standing near (quests/quest-credit.ts).

import isValidUuid from "@/isValidUuid";
import { PARTY_SHARE_RADIUS } from "@/Parties/party-rules";
import type { ILorahworldServerGameState } from "../game-state-schema";
import type { ISetPlayerPartyCommand } from "../admin-world-commands";

type TPartyState = Pick<ILorahworldServerGameState, "player_parties">;

/** The party a player in the world is in, or null. */
export function getPlayerPartyId(state: TPartyState, uid: string): string | null {
  return state.player_parties?.[uid] ?? null;
}

/** Put a player in a party (by its id), or out of any (null). */
export function setPlayerParty(
  state: TPartyState,
  uid: string,
  party_id: string | null,
): void {
  if (party_id !== null) {
    state.player_parties = { ...state.player_parties, [uid]: party_id };
  } else if (state.player_parties) {
    delete state.player_parties[uid];
  }
}

/** Whether two different players are in the same party. */
export function arePlayersInSameParty(state: TPartyState, a: string, b: string): boolean {
  if (a === b) {
    return false;
  }
  const party: string | null = getPlayerPartyId(state, a);
  return party !== null && party === getPlayerPartyId(state, b);
}

/**
 * The members of `uid`'s party among `candidates` standing within
 * `radius` of them (between their feet), `uid` left out. None for a player
 * in no party.
 */
export function listPartyMembersNear(
  state: Pick<ILorahworldServerGameState, "player_parties" | "player_positions">,
  uid: string,
  candidates: readonly string[],
  radius: number = PARTY_SHARE_RADIUS,
): string[] {
  const center = state.player_positions[uid]?.position;
  if (!center || getPlayerPartyId(state, uid) === null) {
    return [];
  }
  return candidates.filter((other): boolean => {
    if (!arePlayersInSameParty(state, uid, other)) {
      return false;
    }
    const position = state.player_positions[other]?.position;
    return (
      !!position &&
      Math.hypot(position[0] - center[0], position[1] - center[1], position[2] - center[2]) <=
        radius
    );
  });
}

/**
 * The server telling the world a player joined or left a party. Ignored
 * for a player no longer in the world (they took their party with them).
 * True when it changed anything.
 */
export function applySetPlayerParty(
  state: Pick<ILorahworldServerGameState, "player_parties" | "users">,
  command: ISetPlayerPartyCommand,
): boolean {
  if (command.type !== "setPlayerParty") {
    throw new TypeError("Invalid command instance for a player's party! type !== 'setPlayerParty'");
  }
  if (!isValidUuid(command.uid)) {
    throw new TypeError("Invalid user ID for a player's party!");
  }
  if (!state.users.includes(command.uid)) {
    return false;
  }
  if (getPlayerPartyId(state, command.uid) === command.party_id) {
    return false;
  }
  setPlayerParty(state, command.uid, command.party_id);
  return true;
}
