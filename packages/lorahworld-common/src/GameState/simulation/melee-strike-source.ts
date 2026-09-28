// melee-strike-source.ts
//
// Which strike a `meleeAttack` makes: the named weapon's own strike (a
// sword slashes), a learned technique bound to it, or — with no weapon
// named — a plain swing. Null when the request cannot be honoured (the
// slot holds no melee weapon any more, the technique is not the weapon's
// or not learned), so the swing is ignored.

import type { MeleeAttackRequest } from "@/SocketEvents/MeleeAttackRequest";
import {
  DEFAULT_MELEE_STRIKE_ID,
  type MeleeStrikeId,
} from "@/Combat/MeleeStrike";
import {
  canItemMakeStrike,
  getItemInnateAbility,
} from "@/ItemAbilities/item-ability-options";
import type { PlayerSkills } from "@/SkillTrees/SkillTreeProgress";
import type { ILorahworldServerGameState } from "../game-state-schema";

export function resolveMeleeAttackStrike(
  state: ILorahworldServerGameState,
  attack: Pick<MeleeAttackRequest, "uid" | "inventory_slot" | "strike_id">,
  skills: PlayerSkills,
): MeleeStrikeId | null {
  if (attack.inventory_slot === undefined) {
    return attack.strike_id === undefined ? DEFAULT_MELEE_STRIKE_ID : null;
  }
  const weapon = state.player_inventories[attack.uid]?.slots[attack.inventory_slot] ?? null;
  if (!weapon) {
    return null;
  }
  const innate = getItemInnateAbility(weapon.item_type_id);
  if (innate?.kind !== "melee_strike") {
    return null;
  }
  const strike_id: MeleeStrikeId = attack.strike_id ?? innate.strike_id;
  return canItemMakeStrike(weapon, strike_id, skills) ? strike_id : null;
}
