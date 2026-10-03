import { describe, expect, test } from "bun:test";
import LorahworldServerGameStateBuilder from "./game-state-builder";
import isValidGameState from "./is-valid-game-state";
import MockServerConfig from "@/tests/MockServerConfig";
import logger from "@/tests/TestsLogger";
import type { WorldJoinRequest } from "@/SocketEvents/JoinGameRequest";
import { DefaultCharacterAppearance } from "@/player";
import type { ServerMobState } from "@/Combat/ServerMobState";
import { getMobTypeDefinition, type MobTypeId } from "@/Combat/MobType";
import { getSpellDefinition, getSpellProjectile } from "@/Combat/Spell";
import {
  BROODMOTHER_BODY_SCALE,
  CAVE_SPIDER_HIT_RADIUS,
  CAVE_SPIDER_HITBOX_CENTER_HEIGHT,
} from "@/Combat/spider-mob-types";
import { listAmbientSpawnPool } from "@/Combat/mob-spawn-pool";
import { WALK_SPEED } from "@/physics/PlayerMovementTuning";

const config = MockServerConfig;

/** The monsters added for the dungeons, and the two that also roam at night. */
const NEW_MONSTERS = ["skeleton", "cave_spider", "broodmother", "wraith", "stone_golem"] as const;
const DUNGEON_ONLY = ["broodmother", "wraith", "stone_golem"] as const;

function builderWithPlayerAt(
  uid: string,
  position: [number, number, number],
): LorahworldServerGameStateBuilder {
  const builder = LorahworldServerGameStateBuilder.defaultGameStateBuilder({
    world_id: "example",
    config,
    logger,
  }) as LorahworldServerGameStateBuilder;
  const join: WorldJoinRequest = {
    type: "join",
    uid,
    character: {
      character_id: crypto.randomUUID(),
      owner_uid: uid,
      name: `p${uid.slice(0, 6)}`,
      appearance: DefaultCharacterAppearance,
    },
  };
  builder.joinGame(join);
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

describe("the dungeon monsters", () => {
  test("are all hostile; the skeleton and the cave spider roam the night, the rest keep to the dungeons", () => {
    for (const id of NEW_MONSTERS) {
      expect(getMobTypeDefinition(id).temperament).toBe("hostile");
    }
    const night = listAmbientSpawnPool("darkness").map((mob) => mob.mob_type_id);
    expect(night).toContain("skeleton");
    expect(night).toContain("cave_spider");
    for (const id of DUNGEON_ONLY) {
      expect(getMobTypeDefinition(id).spawn_weight).toBe(0);
      expect(night).not.toContain(id);
    }
  });

  test("the broodmother is a cave spider grown huge, her hitbox scaled with her", () => {
    const spider = getMobTypeDefinition("cave_spider");
    const brood = getMobTypeDefinition("broodmother");
    expect(spider.hit_radius).toBe(CAVE_SPIDER_HIT_RADIUS);
    expect(spider.hitbox_center_height).toBe(CAVE_SPIDER_HITBOX_CENTER_HEIGHT);
    expect(brood.hit_radius).toBeCloseTo(CAVE_SPIDER_HIT_RADIUS * BROODMOTHER_BODY_SCALE);
    expect(brood.hitbox_center_height).toBeCloseTo(
      CAVE_SPIDER_HITBOX_CENTER_HEIGHT * BROODMOTHER_BODY_SCALE,
    );
    expect(brood.max_health).toBeGreaterThan(spider.max_health * 4);
  });

  test("a cave spider outruns a walking player; a stone golem never does, but hits hardest", () => {
    expect(getMobTypeDefinition("cave_spider").move_speed).toBeGreaterThan(WALK_SPEED);
    const golem = getMobTypeDefinition("stone_golem");
    expect(golem.move_speed).toBeLessThan(WALK_SPEED / 2);
    for (const other of ["slime", "imp", "goblin", "evil_wizard", "bear", "skeleton", "wraith"] as const) {
      expect(golem.attack_damage).toBeGreaterThan(getMobTypeDefinition(other).attack_damage);
      expect(golem.max_health).toBeGreaterThan(getMobTypeDefinition(other).max_health);
    }
  });

  test("a wraith in range hurls a wind gust at the player, carrying its attack damage", () => {
    const uid = crypto.randomUUID();
    const builder = builderWithPlayerAt(uid, [0, 0, 0]);
    const state = builder.exportState();
    const wraith = getMobTypeDefinition("wraith");
    const gust = getSpellProjectile(getSpellDefinition(wraith.ranged_attack!.spell_id))!;
    const mob = mobAt("wraith", [0, 0, 10]);
    state.mobs[mob.mob_id] = mob;

    builder.updateMobs();

    const projectiles = Object.values(state.projectiles);
    expect(projectiles).toHaveLength(1);
    expect(projectiles[0]!.owner).toEqual({ kind: "mob", mob_id: mob.mob_id });
    expect(projectiles[0]!.projectile_type_id).toBe(gust.projectile_type_id);
    expect(projectiles[0]!.impact).toEqual({ kind: "damage", amount: wraith.attack_damage });
    expect(projectiles[0]!.velocity[2]).toBeLessThan(0);
    expect(isValidGameState(state)).toBeTrue();
  });

  test("a stone golem within reach strikes the player", () => {
    const uid = crypto.randomUUID();
    const builder = builderWithPlayerAt(uid, [0, 0, 0]);
    const state = builder.exportState();
    const golem = mobAt("stone_golem", [0, 0, 2]);
    state.mobs[golem.mob_id] = golem;

    builder.updateMobs();

    expect(state.player_states[uid]!.health).toBeLessThan(config.max_health);
    expect(Object.values(state.projectiles)).toHaveLength(0);
    expect(isValidGameState(state)).toBeTrue();
  });
});
