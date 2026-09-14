import type { CastSpellRequest } from "@/SocketEvents/CastSpellRequest";
import type {
  ProjectileImpact,
  ServerProjectileState,
} from "@/Combat/ServerProjectileState";
import {
  getSpellDefinition,
  isSpellId,
  type SpellDefinition,
  type SpellProjectileConfig,
  type SpellSelfHealConfig,
} from "@/Combat/Spell";
import {
  SPELL_CAST_FORWARD_OFFSET,
  secondsToTicks,
} from "@/Combat/combat-constants";
import { getSpellCastHeight } from "@/Combat/character-metrics";
import { aimDirection } from "@/Combat/combat-math";
import isValidUuid from "@/isValidUuid";
import type { PlayerStats } from "@/PlayerStats/PlayerStatsSchema";
import {
  scaleSpellDamage,
  scaleSpellHealing,
} from "@/PlayerStats/stat-modifiers";
import isPlayerAlive from "../isPlayerAlive";
import { healPlayer } from "./apply-healing";
import {
  getPlayerStatsForCombat,
  type ICombatSimulationOpts,
} from "./combat-simulation-opts";

/**
 * Resolve one spell cast: charge the caster its mana, start their cast
 * cooldown, and apply the spell's effect — launch its projectile from just
 * in front of them along the aim direction, or mend the caster's own
 * wounds. Casts from dead players, casts made before the cooldown elapses,
 * casts the caster cannot afford, and self-heals cast at full health are
 * ignored (the mana is kept).
 *
 * All of the spell's numbers (cost, cooldown, the projectile's impact,
 * speed and reach, the self-heal's amount) come from the shared spell
 * registry. A spawned projectile carries its impact and hit radius, so the
 * flight simulation is identical for every spell: the impact stamped onto
 * it is the spell's registry damage or healing scaled by the caster's
 * governing magic stat (Fire Magic for a fireball, Life Magic for a
 * healing orb, and so on), so the simulation never needs to know who cast
 * it.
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
  // Nothing to mend: keep the mana rather than burn it on nothing, the way
  // food is kept when eaten at full health
  if (
    spell.effect.kind === "self_heal" &&
    playerState.health >= playerState.max_health
  ) {
    return;
  }
  playerState.mana -= spell.mana_cost;
  playerState.cast_ready_tick =
    server_tick + secondsToTicks(spell.cooldown_seconds, config.tickrate);

  const casterStats: PlayerStats = getPlayerStatsForCombat(state, uid);
  switch (spell.effect.kind) {
    case "projectile":
      launchSpellProjectile(opts, uid, cast, spell, spell.effect, casterStats);
      return;
    case "self_heal":
      applySelfHeal(opts, uid, spell, spell.effect, casterStats);
      return;
    default: {
      const _exhaustive: never = spell.effect;
      void _exhaustive;
    }
  }
}

/** The impact a projectile carries: the spell's base amount scaled by the caster's stat. */
function scaleProjectileImpact(
  impact: ProjectileImpact,
  caster: PlayerStats,
  governing_stat: SpellDefinition["governing_stat"],
): ProjectileImpact {
  switch (impact.kind) {
    case "damage":
      return {
        kind: "damage",
        amount: scaleSpellDamage(impact.amount, caster, governing_stat),
      };
    case "heal":
      return {
        kind: "heal",
        amount: scaleSpellHealing(impact.amount, caster, governing_stat),
      };
    default: {
      const _exhaustive: never = impact;
      return _exhaustive;
    }
  }
}

function launchSpellProjectile(
  opts: ICombatSimulationOpts,
  uid: string,
  cast: CastSpellRequest,
  spell: SpellDefinition,
  projectileConfig: SpellProjectileConfig,
  casterStats: PlayerStats,
): void {
  const { state, config } = opts;
  const movementData = state.player_positions[uid]!;
  const server_tick: number = state.server_tick;
  const yaw: number = Number.isFinite(cast.yaw) ? cast.yaw : 0;
  const pitch: number = Math.max(
    -Math.PI / 2,
    Math.min(Math.PI / 2, Number.isFinite(cast.pitch) ? cast.pitch : 0),
  );
  const direction: [number, number, number] = aimDirection(yaw, pitch);
  // The cast leaves the caster's body at a height proportional to how tall
  // their character actually is (the appearance's height scale).
  const castHeight: number = getSpellCastHeight(state.player_appearances[uid]);
  const projectile: ServerProjectileState = {
    projectile_id: crypto.randomUUID(),
    projectile_type_id: projectileConfig.projectile_type_id,
    owner: { kind: "player", uid },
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
    impact: scaleProjectileImpact(
      projectileConfig.impact,
      casterStats,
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

function applySelfHeal(
  opts: ICombatSimulationOpts,
  uid: string,
  spell: SpellDefinition,
  selfHeal: SpellSelfHealConfig,
  casterStats: PlayerStats,
): void {
  healPlayer(
    opts,
    uid,
    scaleSpellHealing(selfHeal.heal_amount, casterStats, spell.governing_stat),
    { kind: "player", uid },
  );
}

export default resolveSpellCast;
