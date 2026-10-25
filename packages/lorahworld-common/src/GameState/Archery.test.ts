import { describe, expect, test } from "bun:test";
import { getProjectileImpactAmount } from "@/Combat/ServerProjectileState";
import LorahworldServerGameStateBuilder from "./game-state-builder";
import isValidGameState from "./is-valid-game-state";
import MockServerConfig from "@/tests/MockServerConfig";
import logger from "@/tests/TestsLogger";
import { giveInventoryItem } from "@/tests/giveInventoryItem";
import type { WorldJoinRequest } from "@/SocketEvents/JoinGameRequest";
import type { StartDrawingBowRequest } from "@/SocketEvents/StartDrawingBowRequest";
import type { ReleaseBowRequest } from "@/SocketEvents/ReleaseBowRequest";
import type { ServerMobState } from "@/Combat/ServerMobState";
import type { TCombatLogEntry } from "@/Combat/CombatLogEntry";
import { getMobTypeDefinition } from "@/Combat/MobType";
import { secondsToTicks } from "@/Combat/combat-constants";
import { DefaultCharacterAppearance } from "@/player";
import { countItemsOfType } from "@/Inventory/inventory-slots";
import {
  ARROW_GRAVITY,
  BOWS,
  BOW_MIN_DRAW_FRACTION,
} from "@/Archery";
import {
  getExperienceForSkillLevel,
  getMobHitExperience,
  type PlayerSkills,
} from "@/SkillTrees";
import {
  resolveReleaseBow,
  type IArcherySimulationOpts,
} from "./simulation/apply-bow-actions";
import { dropMobLoot } from "./simulation/apply-mob-loot";
import type { TInventoryLogEntry } from "@/Inventory/InventoryLogEntry";
import { snapshotPlayerState, restoreJoinRecords } from "./player-persistence";

const config = MockServerConfig;
const HUNTING_BOW = BOWS.hunting_bow;
const FULL_DRAW_TICKS = secondsToTicks(HUNTING_BOW.draw_seconds, config.tickrate);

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

/** A spawned archer at the origin: a hunting bow in slot 0, arrows in slot 1. */
function archer(arrows: number = 10): {
  builder: LorahworldServerGameStateBuilder;
  uid: string;
} {
  const uid = crypto.randomUUID();
  const builder = LorahworldServerGameStateBuilder.defaultGameStateBuilder({
    world_id: "example",
    config,
    logger,
  }) as LorahworldServerGameStateBuilder;
  builder.joinGame(joinRequestFor(uid));
  builder.spawnPlayerImmediate(uid);
  const state = builder.exportState();
  state.player_positions[uid]!.position = [0, 0, 0];
  giveInventoryItem(state, uid, "hunting_bow", 1, 0);
  if (arrows > 0) {
    giveInventoryItem(state, uid, "arrow", arrows, 1);
  }
  builder.drainInventoryLog();
  builder.drainCombatLog();
  return { builder, uid };
}

function startDraw(uid: string, inventory_slot: number = 0): StartDrawingBowRequest {
  return { type: "startDrawingBow", uid, inventory_slot, timestamp: 1 };
}

function release(
  uid: string,
  opts: { fire?: boolean; yaw?: number; pitch?: number } = {},
): ReleaseBowRequest {
  return {
    type: "releaseBow",
    uid,
    fire: opts.fire ?? true,
    yaw: opts.yaw ?? 0,
    pitch: opts.pitch ?? 0,
    timestamp: 1,
  };
}

/** Draw for `ticks` server ticks, then release. */
function drawAndRelease(
  builder: LorahworldServerGameStateBuilder,
  uid: string,
  ticks: number,
  opts: { fire?: boolean; yaw?: number; pitch?: number } = {},
): void {
  const state = builder.exportState();
  builder.applyStartDrawingBow(startDraw(uid));
  state.server_tick += ticks;
  builder.applyReleaseBow(release(uid, opts));
}

function arrowsIn(builder: LorahworldServerGameStateBuilder, uid: string): number {
  return countItemsOfType(builder.exportState().player_inventories[uid]!.slots, "arrow");
}

function goblinAt(
  position: [number, number, number],
  overrides: Partial<ServerMobState> = {},
): ServerMobState {
  return {
    mob_id: crypto.randomUUID(),
    mob_type_id: "goblin",
    position,
    velocity: [0, 0, 0],
    health: getMobTypeDefinition("goblin").max_health,
    facing_yaw: Math.PI,
    wander_yaw: 0,
    next_wander_tick: 1_000_000,
    ...overrides,
  };
}

function kinds(log: readonly TCombatLogEntry[]): string[] {
  return log.map((entry) => entry.kind);
}

describe("Drawing a bow", () => {
  test("a draw starts on the tick it lands, from a slot holding a bow", () => {
    const { builder, uid } = archer();
    const state = builder.exportState();
    state.server_tick = 50;
    builder.applyStartDrawingBow(startDraw(uid));
    expect(state.player_states[uid]!.bow_draw).toEqual({
      bow_id: "hunting_bow",
      inventory_slot: 0,
      started_tick: 50,
    });
    expect(isValidGameState(state)).toBeTrue();
  });

  test("no bow, or no arrows, no draw", () => {
    const { builder, uid } = archer(0);
    builder.applyStartDrawingBow(startDraw(uid));
    expect(builder.exportState().player_states[uid]!.bow_draw).toBeUndefined();
    const other = archer();
    other.builder.applyStartDrawingBow(startDraw(other.uid, 1)); // the arrows' slot
    expect(other.builder.exportState().player_states[other.uid]!.bow_draw).toBeUndefined();
  });
});

describe("Loosing an arrow", () => {
  test("a full draw looses one arrow with gravity, spending one from the pockets", () => {
    const { builder, uid } = archer(10);
    drawAndRelease(builder, uid, FULL_DRAW_TICKS);
    const state = builder.exportState();
    expect(state.player_states[uid]!.bow_draw).toBeUndefined();
    const arrows = Object.values(state.projectiles);
    expect(arrows).toHaveLength(1);
    const arrow = arrows[0]!;
    expect(arrow.projectile_type_id).toBe("arrow");
    expect(arrow.owner).toEqual({ kind: "player", uid });
    expect(arrow.impact).toEqual({ kind: "damage", amount: HUNTING_BOW.damage });
    expect(arrow.gravity).toBe(ARROW_GRAVITY);
    expect(arrow.skill_tree_id).toBe("archery");
    expect(arrow.drop_item_type_id).toBe("arrow");
    expect(Math.hypot(...arrow.velocity)).toBeCloseTo(HUNTING_BOW.arrow_speed);
    expect(arrowsIn(builder, uid)).toBe(9);
    expect(builder.drainInventoryLog()).toEqual([{ kind: "inventoryUpdated", uid }]);
    expect(kinds(builder.drainCombatLog())).toEqual(["projectileSpawned"]);
    expect(isValidGameState(state)).toBeTrue();
  });

  test("a half draw hits half as hard", () => {
    const { builder, uid } = archer();
    drawAndRelease(builder, uid, Math.ceil(FULL_DRAW_TICKS / 2));
    const arrow = Object.values(builder.exportState().projectiles)[0]!;
    expect(getProjectileImpactAmount(arrow.impact)).toBeLessThan(HUNTING_BOW.damage * 0.6);
    expect(getProjectileImpactAmount(arrow.impact)).toBeGreaterThan(HUNTING_BOW.damage * 0.4);
  });

  test("a draw too short just lowers the bow: no arrow flies or is spent", () => {
    const { builder, uid } = archer(10);
    drawAndRelease(builder, uid, Math.floor(FULL_DRAW_TICKS * BOW_MIN_DRAW_FRACTION) - 1);
    expect(Object.keys(builder.exportState().projectiles)).toHaveLength(0);
    expect(arrowsIn(builder, uid)).toBe(10);
    expect(builder.exportState().player_states[uid]!.bow_draw).toBeUndefined();
  });

  test("a release without fire lowers the bow", () => {
    const { builder, uid } = archer(10);
    drawAndRelease(builder, uid, FULL_DRAW_TICKS, { fire: false });
    expect(Object.keys(builder.exportState().projectiles)).toHaveLength(0);
    expect(arrowsIn(builder, uid)).toBe(10);
  });

  test("a bow moved out of its slot mid-draw looses nothing", () => {
    const { builder, uid } = archer(10);
    const state = builder.exportState();
    builder.applyStartDrawingBow(startDraw(uid));
    giveInventoryItem(state, uid, "dirt_block", 1, 0);
    state.server_tick += FULL_DRAW_TICKS;
    builder.applyReleaseBow(release(uid));
    expect(Object.keys(state.projectiles)).toHaveLength(0);
    expect(arrowsIn(builder, uid)).toBe(10);
  });

  test("a release with nothing drawn is ignored", () => {
    const { builder, uid } = archer(10);
    builder.applyReleaseBow(release(uid));
    expect(Object.keys(builder.exportState().projectiles)).toHaveLength(0);
  });

  test("Volley fans three arrows at full draw for the price of one", () => {
    const { builder, uid } = archer(10);
    const state = builder.exportState();
    state.player_skills[uid] = {
      archery: {
        experience: getExperienceForSkillLevel(15),
        ranks: { honed_arrowheads: 3, deadeye: 1, volley: 1 },
      },
    };
    drawAndRelease(builder, uid, FULL_DRAW_TICKS);
    const arrows = Object.values(state.projectiles);
    expect(arrows).toHaveLength(3);
    expect(arrowsIn(builder, uid)).toBe(9);
    // Only the arrow actually spent can be found again
    expect(arrows.filter((arrow) => arrow.drop_item_type_id === "arrow")).toHaveLength(1);
    // Fanned: three different headings
    const headings = new Set(arrows.map((arrow) => Math.atan2(arrow.velocity[0], arrow.velocity[2]).toFixed(3)));
    expect(headings.size).toBe(3);
  });

  test("Steady Draw reaches full draw sooner", () => {
    const { builder, uid } = archer(10);
    const state = builder.exportState();
    state.player_skills[uid] = {
      archery: { experience: getExperienceForSkillLevel(3), ranks: { steady_draw: 3 } },
    };
    drawAndRelease(builder, uid, secondsToTicks(HUNTING_BOW.draw_seconds * 0.7, config.tickrate));
    const arrow = Object.values(state.projectiles)[0]!;
    expect(getProjectileImpactAmount(arrow.impact)).toBeCloseTo(HUNTING_BOW.damage);
  });

  test("Fletcher's Thrift can keep the arrow, and a kept arrow is never found again", () => {
    const { builder, uid } = archer(10);
    const state = builder.exportState();
    state.player_skills[uid] = {
      archery: {
        experience: getExperienceForSkillLevel(5),
        ranks: { steady_draw: 3, fletchers_thrift: 2 },
      },
    };
    const inventoryLog: TInventoryLogEntry[] = [];
    const combatLog: TCombatLogEntry[] = [];
    const opts: IArcherySimulationOpts = {
      state,
      config,
      logger,
      livingPlayers: [uid],
      log: (entry) => combatLog.push(entry),
      logInventory: (entry) => inventoryLog.push(entry),
      random: () => 0, // always under the 40% chance
    };
    builder.applyStartDrawingBow(startDraw(uid));
    state.server_tick += FULL_DRAW_TICKS;
    resolveReleaseBow(opts, release(uid));
    expect(arrowsIn(builder, uid)).toBe(10);
    expect(inventoryLog).toHaveLength(0);
    const arrow = Object.values(state.projectiles)[0]!;
    expect(arrow.drop_item_type_id).toBeUndefined();
  });
});

describe("Arrows in flight", () => {
  test("an arrow arcs down under gravity", () => {
    const { builder, uid } = archer();
    const state = builder.exportState();
    drawAndRelease(builder, uid, FULL_DRAW_TICKS, { pitch: 0.2 });
    const arrow = Object.values(state.projectiles)[0]!;
    const startY = arrow.position[1];
    const startVy = arrow.velocity[1];
    for (let tick = 0; tick < 10; tick++) {
      builder.updateProjectiles();
    }
    const flown = state.projectiles[arrow.projectile_id]!;
    expect(flown.velocity[1]).toBeCloseTo(startVy - ARROW_GRAVITY * (10 / config.tickrate));
    // Below where a straight line would have carried it
    expect(flown.position[1]).toBeLessThan(startY + startVy * (10 / config.tickrate));
  });

  test("an arrow that wounds a mob trains its owner's archery", () => {
    const { builder, uid } = archer();
    const state = builder.exportState();
    const goblin = goblinAt([0, 0, 8], { health: 100 });
    state.mobs[goblin.mob_id] = goblin;
    drawAndRelease(builder, uid, FULL_DRAW_TICKS);
    builder.drainCombatLog();
    for (let tick = 0; tick < config.tickrate; tick++) {
      builder.updateProjectiles();
    }
    expect(state.mobs[goblin.mob_id]!.health).toBe(100 - HUNTING_BOW.damage);
    expect(state.player_skills[uid]?.archery?.experience).toBe(HUNTING_BOW.damage);
    const log = kinds(builder.drainCombatLog());
    expect(log).toContain("entityDamaged");
    expect(log).toContain("skillsUpdated");
    // A hit arrow is spent: nothing to pick up
    expect(Object.keys(state.dropped_items)).toHaveLength(0);
  });

  test("a killing arrow earns the kill bonus and the mob drops its loot", () => {
    const { builder, uid } = archer();
    const state = builder.exportState();
    const goblin = goblinAt([0, 0, 8], { health: 5 });
    state.mobs[goblin.mob_id] = goblin;
    drawAndRelease(builder, uid, FULL_DRAW_TICKS);
    for (let tick = 0; tick < config.tickrate; tick++) {
      builder.updateProjectiles();
    }
    expect(state.mobs[goblin.mob_id]).toBeUndefined();
    expect(state.player_skills[uid]?.archery?.experience).toBe(
      getMobHitExperience({
        damage_dealt: 5,
        killed: true,
        mob_max_health: getMobTypeDefinition("goblin").max_health,
      }),
    );
  });

  test("an arrow that misses is left lying where it lands", () => {
    const { builder, uid } = archer();
    const state = builder.exportState();
    drawAndRelease(builder, uid, FULL_DRAW_TICKS, { pitch: -0.4 });
    builder.drainInventoryLog();
    for (let tick = 0; tick < config.tickrate * 2; tick++) {
      builder.updateProjectiles();
    }
    expect(Object.keys(state.projectiles)).toHaveLength(0);
    const drops = Object.values(state.dropped_items);
    expect(drops).toHaveLength(1);
    expect(drops[0]!.item).toMatchObject({ item_type_id: "arrow", quantity: 1 });
    expect(drops[0]!.dropped_by_uid).toBe(uid);
    expect(builder.drainInventoryLog().map((entry) => entry.kind)).toContain(
      "droppedItemUpdated",
    );
    expect(isValidGameState(state)).toBeTrue();
  });
});

describe("Skill points through the builder", () => {
  test("a point is spent, logged, and a reset takes it back", () => {
    const { builder, uid } = archer();
    const state = builder.exportState();
    state.player_skills[uid] = {
      archery: { experience: getExperienceForSkillLevel(2), ranks: {} },
    };
    builder.applySpendSkillPoint({
      type: "spendSkillPoint",
      uid,
      tree_id: "archery",
      skill_id: "steady_draw",
      timestamp: 1,
    });
    expect(state.player_skills[uid]?.archery?.ranks.steady_draw).toBe(1);
    expect(kinds(builder.drainCombatLog())).toEqual(["skillsUpdated"]);

    // A locked skill is refused silently
    builder.applySpendSkillPoint({
      type: "spendSkillPoint",
      uid,
      tree_id: "archery",
      skill_id: "volley",
      timestamp: 1,
    });
    expect(state.player_skills[uid]?.archery?.ranks.volley).toBeUndefined();
    expect(builder.drainCombatLog()).toHaveLength(0);

    builder.applyResetSkillTree({ type: "resetSkillTree", uid, tree_id: "archery", timestamp: 1 });
    expect(state.player_skills[uid]?.archery).toEqual({
      experience: getExperienceForSkillLevel(2),
      ranks: {},
    });
    expect(kinds(builder.drainCombatLog())).toEqual(["skillsUpdated"]);
    expect(isValidGameState(state)).toBeTrue();
  });

  test("skill progress persists across a leave and a join", () => {
    const { builder, uid } = archer();
    const state = builder.exportState();
    const skills: PlayerSkills = {
      archery: { experience: 321, ranks: { steady_draw: 2 } },
    };
    state.player_skills[uid] = skills;
    const snapshot = snapshotPlayerState(state, uid)!;
    expect(snapshot.state.skills).toEqual(skills);
    const restored = restoreJoinRecords(snapshot.state, "example", DefaultCharacterAppearance);
    expect(restored.skills).toEqual(skills);
    expect(restoreJoinRecords(null, "example", DefaultCharacterAppearance).skills).toEqual({});
    builder.leaveGame(uid);
    expect(state.player_skills[uid]).toBeUndefined();
  });
});

describe("Mob loot", () => {
  test("a slain goblin drops what its loot table rolls", () => {
    const { builder } = archer();
    const state = builder.exportState();
    const log: TInventoryLogEntry[] = [];
    // Every roll 0: every entry drops, at the smallest quantity
    const ids = dropMobLoot(
      { state, config, logger, livingPlayers: [], log: (entry) => log.push(entry), roll: () => 0 },
      goblinAt([3, 0, 3]),
    );
    const drops = ids.map((id) => state.dropped_items[id]!.item);
    expect(drops.map((item) => item.item_type_id).sort()).toEqual([
      "arrow",
      "hoe",
      "hunting_bow",
      "iron_battleaxe",
      "iron_sword",
      "longbow",
      "torch",
      "wheat_seeds",
    ]);
    expect(drops.find((item) => item.item_type_id === "arrow")!.quantity).toBe(2);
    expect(drops.find((item) => item.item_type_id === "wheat_seeds")!.quantity).toBe(1);
    expect(drops.find((item) => item.item_type_id === "torch")!.quantity).toBe(1);
    expect(log).toHaveLength(8);
  });

  test("a mob without loot drops nothing", () => {
    const { builder } = archer();
    const state = builder.exportState();
    expect(
      dropMobLoot(
        { state, config, logger, livingPlayers: [], log: () => {}, roll: () => 0 },
        { mob_type_id: "slime", position: [0, 0, 0] },
      ),
    ).toEqual([]);
  });
});
