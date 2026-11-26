// PvpSetting.test.ts
//
// A world's PvP setting: enabled by default, players' swings and damaging
// projectiles wound each other; with it disabled a swing passes over the
// other players and a fireball flies straight through them — while mobs
// still take the blows and still bite back, and healing still lands.
// Switching it back lets players hurt each other again.

import { describe, expect, test } from "bun:test";
import MockServerConfig from "@/tests/MockServerConfig";
import logger from "@/tests/TestsLogger";
import { giveSpellFoci, spellFocusSlot } from "@/tests/giveSpellFoci";
import { DefaultCharacterAppearance } from "@/player";
import { getProjectileImpactAmount } from "@/Combat/ServerProjectileState";
import { getMobTypeDefinition } from "@/Combat/MobType";
import { getSpellDefinition, getSpellProjectile } from "@/Combat/Spell";
import type { ServerMobState } from "@/Combat/ServerMobState";
import type { CastSpellRequest } from "@/SocketEvents/CastSpellRequest";
import { MELEE_ATTACK_DAMAGE } from "@/Combat/combat-constants";
import { DEFAULT_PVP_SETTING, isValidPvpSetting } from "@/WorldDefinition";
import { TUTORIAL_WORLD_ROW_SETTINGS } from "@/Tutorial/tutorial-world";
import LorahworldServerGameStateBuilder from "./game-state-builder";
import createDefaultGameState from "./createDefaultGameState";
import isValidGameState from "./is-valid-game-state";
import { isAdminWorldCommand, type ISetPvpCommand } from "./admin-world-commands";
import { canSourceHarmPlayer, isPvpEnabled } from "./simulation/apply-set-pvp";
import { damagePlayer } from "./simulation/apply-damage";

const config = MockServerConfig;
const ATTACKER = "11111111-1111-4111-8111-111111111111";
const VICTIM = "22222222-2222-4222-8222-222222222222";

const setPvp = (pvp: ISetPvpCommand["pvp"]): ISetPvpCommand => ({ type: "setPvp", pvp });

function fireballImpact(): number {
  const projectile = getSpellProjectile(getSpellDefinition("fireball"));
  if (!projectile) {
    throw new Error("the fireball launches no projectile");
  }
  return getProjectileImpactAmount(projectile.impact);
}

function healingOrbImpact(): number {
  const projectile = getSpellProjectile(getSpellDefinition("healing_orb"));
  if (!projectile) {
    throw new Error("the healing orb launches no projectile");
  }
  return getProjectileImpactAmount(projectile.impact);
}

function slimeAt(position: [number, number, number]): ServerMobState {
  return {
    mob_id: crypto.randomUUID(),
    mob_type_id: "slime",
    position,
    velocity: [0, 0, 0],
    health: getMobTypeDefinition("slime").max_health,
    facing_yaw: 0,
    wander_yaw: 0,
    next_wander_tick: 0,
  };
}

function castFrom(uid: string, spell_id: "fireball" | "healing_orb"): CastSpellRequest {
  return {
    type: "castSpell",
    uid,
    spell_id,
    inventory_slot: spellFocusSlot(spell_id),
    yaw: 0,
    pitch: 0,
    timestamp: 1,
  };
}

/** The attacker at the origin facing +z, the victim `victim_z` ahead of them. */
function twoPlayers(pvp: ISetPvpCommand["pvp"], victim_z: number = 1.5) {
  const builder = LorahworldServerGameStateBuilder.defaultGameStateBuilder({
    world_id: "example",
    config,
    logger,
  }) as LorahworldServerGameStateBuilder;
  const join = (uid: string, name: string) => {
    builder.joinGame({
      type: "join",
      uid,
      character: {
        character_id: crypto.randomUUID(),
        owner_uid: uid,
        name,
        appearance: DefaultCharacterAppearance,
      },
    });
    builder.spawnPlayerImmediate(uid);
    giveSpellFoci(builder.exportState(), uid);
  };
  join(ATTACKER, "Attacker");
  join(VICTIM, "Victim");
  const state = builder.exportState();
  state.player_positions[ATTACKER]!.position = [0, 0, 0];
  state.player_positions[VICTIM]!.position = [0, 0, victim_z];
  builder.applySetPvp(setPvp(pvp));
  return { builder, state };
}

/** Fly the world's projectiles for `seconds`. */
function flyProjectiles(builder: LorahworldServerGameStateBuilder, seconds: number): void {
  for (let tick = 0; tick < config.tickrate * seconds; tick++) {
    builder.updateProjectiles();
  }
}

describe("PvP setting", () => {
  test("a new world allows PvP, the tutorial does not, and the state carries it", () => {
    expect(DEFAULT_PVP_SETTING).toBe("enabled");
    expect(isValidPvpSetting("enabled")).toBeTrue();
    expect(isValidPvpSetting("disabled")).toBeTrue();
    expect(isValidPvpSetting("on")).toBeFalse();
    const state = createDefaultGameState("example");
    expect(state.pvp).toBe("enabled");
    expect(isPvpEnabled(state)).toBeTrue();
    expect(isValidGameState(state)).toBeTrue();
    expect(createDefaultGameState("example", { pvp: "disabled" }).pvp).toBe("disabled");
    expect(TUTORIAL_WORLD_ROW_SETTINGS.pvp).toBe("disabled");
  });

  test("only another player's blows are held back", () => {
    const state = createDefaultGameState("example", { pvp: "disabled" });
    expect(canSourceHarmPlayer(state, { kind: "player", uid: ATTACKER }, VICTIM)).toBeFalse();
    // A player's own harm (drowning, a fall) and a mob's still land
    expect(canSourceHarmPlayer(state, { kind: "player", uid: VICTIM }, VICTIM)).toBeTrue();
    expect(canSourceHarmPlayer(state, { kind: "mob", mob_id: "m" }, VICTIM)).toBeTrue();
    state.pvp = "enabled";
    expect(canSourceHarmPlayer(state, { kind: "player", uid: ATTACKER }, VICTIM)).toBeTrue();
  });

  test("with PvP disabled a swing passes over the other player but still hits a mob", () => {
    const { builder, state } = twoPlayers("disabled");
    const mob = slimeAt([0.5, 0, 1.5]);
    state.mobs[mob.mob_id] = mob;

    builder.applyMeleeAttack({ type: "meleeAttack", uid: ATTACKER, yaw: 0, timestamp: 1 });

    expect(state.player_states[VICTIM]!.health).toBe(config.max_health);
    expect(state.mobs[mob.mob_id]!.health).toBeLessThan(getMobTypeDefinition("slime").max_health);
    const damaged = builder.drainCombatLog().filter((entry) => entry.kind === "entityDamaged");
    expect(damaged.map((entry) => entry.target.kind)).toEqual(["mob"]);
  });

  test("switching PvP back on lets the swing wound the other player again", () => {
    const { builder, state } = twoPlayers("disabled");
    const result = builder.applySetPvp(setPvp("enabled"));
    expect(result).toEqual({ previous: "disabled", pvp: "enabled" });

    builder.applyMeleeAttack({ type: "meleeAttack", uid: ATTACKER, yaw: 0, timestamp: 1 });

    expect(state.player_states[VICTIM]!.health).toBe(config.max_health - MELEE_ATTACK_DAMAGE);
  });

  test("with PvP disabled a fireball flies through the other player to the mob behind them", () => {
    const { builder, state } = twoPlayers("disabled", 3);
    const mob = slimeAt([0, 0, 6]);
    state.mobs[mob.mob_id] = mob;
    builder.applyCastSpell(castFrom(ATTACKER, "fireball"));
    builder.drainCombatLog();

    flyProjectiles(builder, 2);

    expect(state.player_states[VICTIM]!.health).toBe(config.max_health);
    expect(state.mobs[mob.mob_id]?.health ?? 0).toBeLessThan(
      getMobTypeDefinition("slime").max_health,
    );
    expect(Object.keys(state.projectiles)).toHaveLength(0);
  });

  test("with PvP enabled the same fireball bursts on the player in its way", () => {
    const { builder, state } = twoPlayers("enabled", 3);
    const mob = slimeAt([0, 0, 6]);
    state.mobs[mob.mob_id] = mob;
    builder.applyCastSpell(castFrom(ATTACKER, "fireball"));

    flyProjectiles(builder, 2);

    expect(state.player_states[VICTIM]!.health).toBe(config.max_health - fireballImpact());
    expect(state.mobs[mob.mob_id]!.health).toBe(getMobTypeDefinition("slime").max_health);
  });

  test("with PvP disabled a healing orb still mends another player", () => {
    const { builder, state } = twoPlayers("disabled", 5);
    state.player_states[VICTIM]!.health = 50;
    builder.applyCastSpell(castFrom(ATTACKER, "healing_orb"));

    flyProjectiles(builder, 1);

    expect(state.player_states[VICTIM]!.health).toBe(50 + healingOrbImpact());
  });

  test("with PvP disabled mobs still bite, and damagePlayer refuses a player's blow", () => {
    const { builder, state } = twoPlayers("disabled", 20);
    const mob = slimeAt([0, 0, 1]);
    state.mobs[mob.mob_id] = mob;

    builder.updateMobs();

    expect(state.player_states[ATTACKER]!.health).toBe(
      config.max_health - getMobTypeDefinition("slime").attack_damage,
    );

    const log: unknown[] = [];
    damagePlayer({ state, log: (entry) => log.push(entry) }, VICTIM, 10, {
      kind: "player",
      uid: ATTACKER,
    });
    expect(state.player_states[VICTIM]!.health).toBe(config.max_health);
    expect(log).toHaveLength(0);
  });

  test("setPvp is an admin world command", () => {
    expect(isAdminWorldCommand(setPvp("disabled"))).toBeTrue();
    expect(isAdminWorldCommand({ type: "setPvpNot" })).toBeFalse();
  });
});
