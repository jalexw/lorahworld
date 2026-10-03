import { describe, expect, test } from "bun:test";
import LorahworldServerGameStateBuilder from "./game-state-builder";
import isValidGameState from "./is-valid-game-state";
import MockServerConfig from "@/tests/MockServerConfig";
import logger from "@/tests/TestsLogger";
import { joinRequestFor } from "@/tests/dungeon-test-world";
import type { ServerMobState } from "@/Combat/ServerMobState";
import { getMobTypeDefinition, type MobTypeId } from "@/Combat/MobType";
import { getSpellDefinition, getSpellProjectile } from "@/Combat/Spell";
import { listAmbientSpawnPool } from "@/Combat/mob-spawn-pool";
import { WALK_SPEED } from "@/physics/PlayerMovementTuning";

const config = MockServerConfig;
const CASTLE_MONSTERS = ["hellhound", "dread_knight", "demon_king"] as const;

function builderWithPlayerAt(uid: string, position: [number, number, number]): LorahworldServerGameStateBuilder {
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

function mobAt(mob_type_id: MobTypeId, position: [number, number, number]): ServerMobState {
  return {
    mob_id: crypto.randomUUID(),
    mob_type_id,
    position,
    velocity: [0, 0, 0],
    health: getMobTypeDefinition(mob_type_id).max_health,
    facing_yaw: 0,
    wander_yaw: 0,
    next_wander_tick: 0,
  };
}

describe("the Demon King's Castle's monsters", () => {
  test("are hostile and keep to the castle", () => {
    const night = listAmbientSpawnPool("darkness").map((mob) => mob.mob_type_id);
    for (const id of CASTLE_MONSTERS) {
      expect(getMobTypeDefinition(id).temperament).toBe("hostile");
      expect(getMobTypeDefinition(id).spawn_weight).toBe(0);
      expect(night).not.toContain(id);
    }
  });

  test("a hellhound outruns a walking player; a dread knight never does, but outlasts and outhits the hound", () => {
    const hound = getMobTypeDefinition("hellhound");
    const knight = getMobTypeDefinition("dread_knight");
    expect(hound.move_speed).toBeGreaterThan(WALK_SPEED);
    expect(knight.move_speed).toBeLessThan(WALK_SPEED);
    expect(knight.max_health).toBeGreaterThan(hound.max_health * 3);
    expect(knight.attack_damage).toBeGreaterThan(hound.attack_damage);
  });

  test("the Demon King is the toughest thing in the world", () => {
    const king = getMobTypeDefinition("demon_king");
    for (const other of ["stone_golem", "broodmother", "dread_knight", "evil_wizard"] as const) {
      expect(king.max_health).toBeGreaterThan(getMobTypeDefinition(other).max_health * 2);
    }
  });

  test("from across the hall the Demon King hurls a meteor as great as a player's", () => {
    const uid = crypto.randomUUID();
    const builder = builderWithPlayerAt(uid, [0, 0, 0]);
    const state = builder.exportState();
    const king = getMobTypeDefinition("demon_king");
    const meteor = getSpellProjectile(getSpellDefinition(king.ranged_attack!.spell_id))!;
    const mob = mobAt("demon_king", [0, 0, 12]);
    state.mobs[mob.mob_id] = mob;

    builder.updateMobs();

    const projectiles = Object.values(state.projectiles);
    expect(projectiles).toHaveLength(1);
    expect(projectiles[0]!.owner).toEqual({ kind: "mob", mob_id: mob.mob_id });
    expect(projectiles[0]!.impact).toEqual({ kind: "damage", amount: king.attack_damage });
    expect(projectiles[0]!.scale).toBe(meteor.scale);
    expect(state.player_states[uid]!.health).toBe(config.max_health);
    // He gives no ground, but closes in
    expect(state.mobs[mob.mob_id]!.position[2]).toBeLessThanOrEqual(12);
    expect(isValidGameState(state)).toBeTrue();
  });

  test("up close the Demon King cleaves instead, and never backs away", () => {
    const uid = crypto.randomUUID();
    const builder = builderWithPlayerAt(uid, [0, 0, 0]);
    const state = builder.exportState();
    const mob = mobAt("demon_king", [0, 0, 2]);
    state.mobs[mob.mob_id] = mob;

    builder.updateMobs();

    expect(Object.values(state.projectiles)).toHaveLength(0);
    expect(state.player_states[uid]!.health).toBeLessThan(config.max_health);
    expect(state.mobs[mob.mob_id]!.position[2]).toBeLessThanOrEqual(2);
    expect(isValidGameState(state)).toBeTrue();
  });
});
