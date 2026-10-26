// apply-drowning.ts
//
// Once a tick, every living player whose eyes are under open water holds
// their breath, and drowns when it runs out (see
// `physics/water/breath.ts`); everyone else — and anyone breathing water
// (the water breathing status effect) — gets their breath back. A
// drowning hit is the water's doing, not an enemy's: never mitigated by
// Defense, ignored in god mode, and logged like the /suicide — the player
// as both source and target — so the client plays its usual hurt and death
// feedback. A drowning death is recorded like any other killing blow.

import { getPlayerHitboxCenterHeight } from "@/Combat/character-metrics";
import {
  getCharacterCrouchEyeDrop,
  getCharacterEyeHeight,
} from "@/player/character-metrics";
import {
  DROWNING_HIT_FRACTION,
  isHeadUnderWater,
  stepBreath,
} from "@/physics/water/breath";
import { breathesWater } from "@/StatusEffects/combat-effects";
import { worldCollisionForGameState } from "../ground-sampler";
import { isPlayerInvulnerable } from "./apply-admin-set-game-mode";
import type { IApplyDamageOpts } from "./combat-simulation-opts";

export function applyDrowning(
  opts: IApplyDamageOpts,
  living_players: Iterable<string>,
  chunk_size: number,
  delta_seconds: number,
): void {
  const { state, log } = opts;
  let world: ReturnType<typeof worldCollisionForGameState> | null = null;
  for (const uid of living_players) {
    const player = state.player_states[uid];
    const movement = state.player_positions[uid];
    if (!player || !movement || player.health <= 0) {
      continue;
    }
    world ??= worldCollisionForGameState(state, chunk_size);
    const appearance = state.player_appearances[uid];
    const eye_height: number =
      getCharacterEyeHeight(appearance) -
      (movement.crouching ? getCharacterCrouchEyeDrop(appearance) : 0);
    // A player breathing water (a potion of water breathing) gets their
    // breath back under water as if they had surfaced
    const step = stepBreath(
      player,
      !breathesWater(player.status_effects) &&
        isHeadUnderWater(world, movement.position, eye_height),
      delta_seconds,
    );
    if (step.breath === undefined) {
      delete player.breath;
    } else {
      player.breath = step.breath;
    }
    if (step.drowning_seconds === undefined) {
      delete player.drowning_seconds;
    } else {
      player.drowning_seconds = step.drowning_seconds;
    }
    if (step.hits === 0 || isPlayerInvulnerable(state, uid)) {
      continue;
    }
    const amount: number = Math.min(
      player.health,
      step.hits * DROWNING_HIT_FRACTION * player.max_health,
    );
    if (!(amount > 0)) {
      continue;
    }
    player.health -= amount;
    log({
      kind: "entityDamaged",
      target: { kind: "player", uid },
      source: { kind: "player", uid },
      amount,
      position: [
        movement.position[0],
        movement.position[1] + getPlayerHitboxCenterHeight(appearance),
        movement.position[2],
      ],
    });
    if (player.health <= 0) {
      player.health = 0;
      state.player_last_death[uid] = state.server_tick;
      opts.onPlayerKilled?.(uid);
    }
  }
}
