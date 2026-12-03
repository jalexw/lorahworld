// apply-set-pvp.ts
//
// The world's PvP setting: whether players may hurt each other. With it
// disabled (an admin's `/pvp disabled`, or a world created that way) a
// player's melee strike passes over the other players in its arc
// (apply-melee-attack.ts) and a damaging projectile they launched flies
// straight through the other players it meets (simulate-projectiles.ts) —
// both ask `isPvpEnabled` — and `damagePlayer` refuses any wound one
// player deals another (`canSourceHarmPlayer`), whatever dealt it.
// Monsters still hurt players, and healing and buffing projectiles still
// land on them. Wherever PvP is on, the members of a party (see
// parties.ts) still spare each other the same way. An admin's `setPvp` is
// applied here in game-loop order like the other admin world commands.

import type { TCombatEntityRef } from "@/Combat/CombatEntityRef";
import type { PvpSetting } from "@/WorldDefinition";
import type { ILorahworldServerGameState } from "../game-state-schema";
import { arePlayersInSameParty } from "./parties";

/** Whether players may hurt each other in the world. */
export function isPvpEnabled(
  state: Pick<ILorahworldServerGameState, "pvp">,
): boolean {
  return state.pvp === "enabled";
}

/**
 * Whether a hit from `source` may wound the player `target_uid`: always
 * for anything but another player (a mob, the world, the player
 * themselves), and for another player only where PvP is enabled — and
 * never for a member of the target's own party.
 */
export function canSourceHarmPlayer(
  state: Pick<ILorahworldServerGameState, "pvp" | "player_parties">,
  source: TCombatEntityRef,
  target_uid: string,
): boolean {
  if (source.kind !== "player" || source.uid === target_uid) {
    return true;
  }
  return isPvpEnabled(state) && !arePlayersInSameParty(state, source.uid, target_uid);
}

export interface IApplyPvpSettingResult {
  /** The setting the world had before the command. */
  previous: PvpSetting;
  /** The setting the world has now. */
  pvp: PvpSetting;
}

/**
 * Switch the world's PvP setting. Applying the current one is harmless;
 * the switch decides the next blow and touches nothing already dealt.
 */
export function applyPvpSetting(
  state: ILorahworldServerGameState,
  pvp: PvpSetting,
): IApplyPvpSettingResult {
  const previous: PvpSetting = state.pvp;
  state.pvp = pvp;
  return { previous, pvp };
}

export default applyPvpSetting;
