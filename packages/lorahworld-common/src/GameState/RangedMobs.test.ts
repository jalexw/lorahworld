import { describe, expect, test } from "bun:test";
import LorahworldServerGameStateBuilder from "./game-state-builder";
import isValidGameState from "./is-valid-game-state";
import MockServerConfig from "@/tests/MockServerConfig";
import logger from "@/tests/TestsLogger";
import type { WorldJoinRequest } from "@/SocketEvents/JoinGameRequest";
import { DefaultCharacterAppearance } from "@/player";
import type { ServerMobState } from "@/Combat/ServerMobState";
import type { TCombatLogEntry } from "@/Combat/CombatLogEntry";
import { getMobTypeDefinition } from "@/Combat/MobType";
import { getSpellDefinition, getSpellProjectile } from "@/Combat/Spell";
import { STRUCTURE_GUARD_LEASH_RADIUS } from "@/Structures";

const config = MockServerConfig;
const WIZARD = getMobTypeDefinition("evil_wizard");
const RANGED = WIZARD.ranged_attack!;
const FIREBALL = getSpellProjectile(getSpellDefinition(RANGED.spell_id))!;

function joinRequestFor(uid: string): WorldJoinRequest {
  return {
    type: "join",
    uid,
    character: {
      character_id: crypto.randomUUID(),
      owner_uid: uid,
      name: `p${uid.slice(0, 6)}`,
      appearance: DefaultCharacterAppearance,
    },
  };
}

function builderWithPlayerAt(
  uid: string,
  position: [number, number, number],
): LorahworldServerGameStateBuilder {
  const builder = LorahworldServerGameStateBuilder.defaultGameStateBuilder({
    world_id: "example",
    config,
    logger,
  }) as LorahworldServerGameStateBuilder;
  builder.joinGame(joinRequestFor(uid));
  builder.spawnPlayerImmediate(uid);
  builder.exportState().player_positions[uid]!.position = position;
  return builder;
}

function mobAt(
  mob_type_id: ServerMobState["mob_type_id"],
  position: [number, number, number],
  overrides: Partial<ServerMobState> = {},
): ServerMobState {
  return {
    mob_id: crypto.randomUUID(),
    mob_type_id,
    position,
    velocity: [0, 0, 0],
    health: getMobTypeDefinition(mob_type_id).max_health,
    facing_yaw: 0,
    wander_yaw: 0,
    next_wander_tick: 0,
    ...overrides,
  };
}

describe("ranged mobs", () => {
  test("an evil wizard in range launches its spell's projectile at the player, owned by the mob and carrying its attack damage", () => {
    const uid = crypto.randomUUID();
    const builder = builderWithPlayerAt(uid, [0, 0, 0]);
    const state = builder.exportState();
    const wizard = mobAt("evil_wizard", [0, 0, 10]);
    state.mobs[wizard.mob_id] = wizard;

    builder.updateMobs();

    const projectiles = Object.values(state.projectiles);
    expect(projectiles).toHaveLength(1);
    const projectile = projectiles[0]!;
    expect(projectile.owner).toEqual({ kind: "mob", mob_id: wizard.mob_id });
    expect(projectile.projectile_type_id).toBe(FIREBALL.projectile_type_id);
    expect(projectile.impact).toEqual({ kind: "damage", amount: WIZARD.attack_damage });
    expect(projectile.hit_radius).toBe(FIREBALL.hit_radius);
    // Flying towards the player (-z), at the spell's speed
    expect(projectile.velocity[2]).toBeLessThan(0);
    expect(Math.hypot(...projectile.velocity)).toBeCloseTo(FIREBALL.speed);
    // Launched from the wizard's cast height
    expect(projectile.position[1]).toBeGreaterThan(RANGED.cast_height - 1);
    expect(wizard.next_attack_tick).toBeGreaterThan(state.server_tick);
    expect(wizard.target_uid).toBe(uid);
    const log: TCombatLogEntry[] = [...builder.drainCombatLog()];
    expect(log.map((e) => e.kind)).toEqual(["projectileSpawned"]);
    // The player was not hurt directly: the projectile has to land first
    expect(state.player_states[uid]!.health).toBe(config.max_health);
    expect(isValidGameState(state)).toBeTrue();

    // The cooldown holds the next shot
    builder.updateMobs();
    expect(Object.keys(state.projectiles)).toHaveLength(1);
  });

  test("a mob's projectile never strikes the mob itself, and credits the mob when it hits a player", () => {
    const uid = crypto.randomUUID();
    const builder = builderWithPlayerAt(uid, [0, 0, 0]);
    const state = builder.exportState();
    // Close enough that the projectile spawns overlapping the wizard's own hitbox
    const wizard = mobAt("evil_wizard", [0, 0, 1.5]);
    state.mobs[wizard.mob_id] = wizard;
    builder.updateMobs();
    builder.drainCombatLog();
    expect(Object.keys(state.projectiles)).toHaveLength(1);

    for (let i = 0; i < 20 && Object.keys(state.projectiles).length > 0; i++) {
      builder.updateProjectiles();
    }
    const log: TCombatLogEntry[] = [...builder.drainCombatLog()];
    const damaged = log.find((e) => e.kind === "entityDamaged");
    expect(damaged).toBeDefined();
    if (damaged?.kind === "entityDamaged") {
      expect(damaged.target).toEqual({ kind: "player", uid });
      expect(damaged.source).toEqual({ kind: "mob", mob_id: wizard.mob_id });
    }
    expect(state.mobs[wizard.mob_id]!.health).toBe(WIZARD.max_health);
    expect(state.player_states[uid]!.health).toBeLessThan(config.max_health);
  });

  test("a wizard backs away from a player inside its keep distance, and holds its ground at range", () => {
    const uid = crypto.randomUUID();
    const builder = builderWithPlayerAt(uid, [0, 0, 0]);
    const state = builder.exportState();
    const close = mobAt("evil_wizard", [0, 0, RANGED.keep_distance - 1], {
      next_attack_tick: 1_000_000,
    });
    const far = mobAt("evil_wizard", [0, 0, WIZARD.attack_range - 1], {
      next_attack_tick: 1_000_000,
    });
    state.mobs[close.mob_id] = close;
    state.mobs[far.mob_id] = far;

    builder.updateMobs();

    // Retreating: moved away from the player along +z, still facing them
    expect(close.velocity[2]).toBeGreaterThan(0);
    expect(Math.cos(close.facing_yaw)).toBeLessThan(0);
    // In range and not crowded: stands still
    expect(far.velocity).toEqual([0, 0, 0]);
    expect(Object.keys(state.projectiles)).toHaveLength(0);
  });

  test("a posted guard past its leash wanders back towards home", () => {
    const uid = crypto.randomUUID();
    // Player far away: nobody to aggro on
    const builder = builderWithPlayerAt(uid, [500, 0, 500]);
    const state = builder.exportState();
    const guard = mobAt("goblin", [STRUCTURE_GUARD_LEASH_RADIUS + 3, 0, 0], {
      home_position: [0, 0, 0],
      next_wander_tick: 1_000_000,
      wander_yaw: Math.PI / 2, // was heading further out (+x)
    });
    state.mobs[guard.mob_id] = guard;

    builder.updateMobs();

    expect(guard.velocity[0]).toBeLessThan(0);
    expect(Math.sin(guard.wander_yaw)).toBeLessThan(0);
    expect(isValidGameState(state)).toBeTrue();
  });
});
