import type { CastSpellRequest } from "@/SocketEvents/CastSpellRequest";
import type { ServerProjectileState } from "@/Combat/ServerProjectileState";
import {
  getSpellDefinition,
  isSpellId,
  type SpellDefinition,
} from "@/Combat/Spell";
import {
  SPELL_CAST_FORWARD_OFFSET,
  secondsToTicks,
} from "@/Combat/combat-constants";
import { getSpellCastHeight } from "@/Combat/character-metrics";
import { aimDirection } from "@/Combat/combat-math";
import isValidUuid from "@/isValidUuid";
import { scaleSpellDamage } from "@/PlayerStats/stat-modifiers";
import isPlayerAlive from "../isPlayerAlive";
import {
  getPlayerStatsForCombat,
  type ICombatSimulationOpts,
} from "./combat-simulation-opts";

/**
 * Resolve one spell cast: charge the caster its mana, start their cast
 * cooldown, and launch the spell's projectile from just in front of them
 * along the aim direction. Casts from dead players, casts made before the
 * cooldown elapses, and casts the caster cannot afford are ignored.
 *
 * All of the spell's numbers (cost, cooldown, projectile damage/speed/reach)
 * come from the shared spell registry, and the spawned projectile carries
 * its damage and hit radius, so this is identical for every spell. The
 * damage stamped onto the projectile is the spell's registry damage scaled
 * by the caster's governing magic stat (Fire Magic for a fireball, Water
 * Magic for a waterball, and so on), so the flight simulation never needs
 * to know who cast it.
 *
 * A malformed request throws (the caller validated it against the wire
 * schema); an ineffective cast is simply ignored.
 */
export function resolveSpellCast(
  opts: ICombatSimulationOpts,
  cast: CastSpellRequest,
): void {
  const { state, config } = opts;
  if (cast.type !== "castSpell") {
    throw new TypeError(
      "Invalid request instance for spell cast! type !== 'castSpell'",
    );
  }
  const uid: string = cast.uid;
  if (!isValidUuid(uid)) {
    throw new TypeError("Invalid user ID for spell cast!");
  }
  if (!isSpellId(cast.spell_id)) {
    throw new TypeError(`Unknown spell to cast: '${String(cast.spell_id)}'`);
  }
  if (!isPlayerAlive(state, uid)) {
    return;
  }
  const playerState = state.player_states[uid];
  const movementData = state.player_positions[uid];
  if (!playerState || !movementData) {
    return;
  }
  const spell: SpellDefinition = getSpellDefinition(cast.spell_id);
  const server_tick: number = state.server_tick;
  if (
    typeof playerState.cast_ready_tick === "number" &&
    server_tick < playerState.cast_ready_tick
  ) {
    return;
  }
  if (playerState.mana < spell.mana_cost) {
    return;
  }
  playerState.mana -= spell.mana_cost;
  playerState.cast_ready_tick =
    server_tick + secondsToTicks(spell.cooldown_seconds, config.tickrate);

  const yaw: number = Number.isFinite(cast.yaw) ? cast.yaw : 0;
  const pitch: number = Math.max(
    -Math.PI / 2,
    Math.min(Math.PI / 2, Number.isFinite(cast.pitch) ? cast.pitch : 0),
  );
  const direction: [number, number, number] = aimDirection(yaw, pitch);
  const projectileConfig = spell.projectile;
  // The cast leaves the caster's body at a height proportional to how tall
  // their character actually is (the appearance's height scale).
  const castHeight: number = getSpellCastHeight(state.player_appearances[uid]);
  const projectile: ServerProjectileState = {
    projectile_id: crypto.randomUUID(),
    projectile_type_id: projectileConfig.projectile_type_id,
    owner_uid: uid,
    position: [
      movementData.position[0] + direction[0] * SPELL_CAST_FORWARD_OFFSET,
      movementData.position[1] +
        castHeight +
        direction[1] * SPELL_CAST_FORWARD_OFFSET,
      movementData.position[2] + direction[2] * SPELL_CAST_FORWARD_OFFSET,
    ],
    velocity: [
      direction[0] * projectileConfig.speed,
      direction[1] * projectileConfig.speed,
      direction[2] * projectileConfig.speed,
    ],
    damage: scaleSpellDamage(
      projectileConfig.damage,
      getPlayerStatsForCombat(state, uid),
      spell.governing_stat,
    ),
    hit_radius: projectileConfig.hit_radius,
    spawned_at_tick: server_tick,
    expires_at_tick:
      server_tick +
      secondsToTicks(projectileConfig.lifetime_seconds, config.tickrate),
  };
  state.projectiles[projectile.projectile_id] = projectile;
  opts.log({
    kind: "projectileSpawned",
    projectile: { ...projectile },
  });
}

export default resolveSpellCast;
