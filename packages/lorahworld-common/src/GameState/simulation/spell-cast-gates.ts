// spell-cast-gates.ts
//
// The casts that would do nothing, refused before any mana is spent (as
// food is kept when eaten at full health): a self-heal at full health, a
// party heal with nobody hurt in reach, a chain with no mob along the aim
// to strike first, a growth spell with nothing growing in reach. (A flower
// field's own check — open grass in reach — finds the cells it then plants,
// so `apply-cast-spell.ts` keeps it.)

import type { SpellDefinition } from "@/Combat/Spell";
import { worldCollisionForGameState } from "../ground-sampler";
import type { ICombatSimulationOpts } from "./combat-simulation-opts";
import { isAnyoneInAuraHurt } from "./spell-buff-effects";
import { findChainStrikeFirstTarget } from "./spell-chain-strike";
import { listGrowableBlocksNear } from "./spell-grow-crops";

/** Whether a cast of `spell` by `uid` along `aim` would do nothing at all. */
export function isSpellCastPointless(
  opts: ICombatSimulationOpts,
  uid: string,
  aim: { yaw: number; pitch: number },
  spell: SpellDefinition,
): boolean {
  const { state, config } = opts;
  const playerState = state.player_states[uid];
  const position = state.player_positions[uid]?.position;
  if (!playerState || !position) {
    return true;
  }
  const { effect } = spell;
  switch (effect.kind) {
    case "self_heal":
    case "self_regen":
      return playerState.health >= playerState.max_health;
    case "aura_heal":
      return !isAnyoneInAuraHurt(opts, uid, effect.radius);
    case "chain_strike":
      return !findChainStrikeFirstTarget(
        state,
        worldCollisionForGameState(state, config.chunk_size),
        uid,
        aim,
        effect.range,
      );
    case "grow_crops":
      return listGrowableBlocksNear(state, position, effect.radius).length === 0;
    default:
      return false;
  }
}
