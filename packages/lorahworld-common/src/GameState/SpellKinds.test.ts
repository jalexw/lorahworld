// The third wave of spells, cast in the builder: breaths and waves in a
// cone, lingering zones that pulse, barrages called down out of the sky,
// a gravity well that drags mobs in, a storm step that cuts through what
// it passes, binding roots and a party's battle hymn.

import { afterEach, describe, expect, spyOn, test } from "bun:test";
import { createWorldBlock, type BlockCellPosition } from "@/Blocks/Block";
import { setWorldBlock } from "@/Blocks/WorldBlockData";
import { getSpellCastHeight } from "@/Combat/character-metrics";
import { getSpellDefinition } from "@/Combat/Spell";
import { secondsToTicks } from "@/Combat/combat-constants";
import {
  findStatusEffect,
  getMobMovementMultiplier,
  hasStatusEffect,
  type StatusEffectInstance,
} from "@/StatusEffects";
import type LorahworldServerGameStateBuilder from "./game-state-builder";
import type { ILorahworldServerGameState } from "./game-state-schema";
import { planSkyBarrage, SKY_BARRAGE_SLANT } from "./simulation/spell-sky-barrage";
import { PULL_STOP_DISTANCE } from "./simulation/mob-knockback";
import { setPlayerParty } from "./simulation/parties";
import {
  MAGIC_TEST_CONFIG as config,
  addMagicPlayer,
  advanceTicks,
  castFromFirstSlot,
  holdFocus,
  learnSkills,
  magicBuilder,
  placeMob,
} from "@/tests/magic-test-world";

function wall(builder: LorahworldServerGameStateBuilder, cells: BlockCellPosition[]): void {
  const state = builder.exportState();
  for (const cell of cells) {
    setWorldBlock(state.blocks, createWorldBlock("DUNGEON_WALL", cell), config.chunk_size);
  }
}

/** The pitch that aims the player's chest at the ground `distance` ahead. */
function pitchAtGround(state: ILorahworldServerGameState, uid: string, distance: number): number {
  return -Math.atan2(getSpellCastHeight(state.player_appearances[uid]), distance);
}

/** Step the world's spell zones on by `ticks`, a tick at a time. */
function runZones(builder: LorahworldServerGameStateBuilder, ticks: number): void {
  for (let i = 0; i < ticks; i++) {
    advanceTicks(builder, 1);
    builder.updateSpellZones();
  }
}

/** Fly the world's projectiles on by `ticks`, a tick at a time. */
function runProjectiles(builder: LorahworldServerGameStateBuilder, ticks: number): void {
  for (let i = 0; i < ticks; i++) {
    advanceTicks(builder, 1);
    builder.updateProjectiles();
  }
}

const ticksPerSecond: number = secondsToTicks(1, config.tickrate);

describe("Dragon's Breath (a cone)", () => {
  test("scorches every mob in the cone and sets the survivors burning — none outside it", () => {
    const builder = magicBuilder();
    const uid = addMagicPlayer(builder);
    const state = builder.exportState();
    learnSkills(state, uid, "fire_magic", { dragons_breath: 1 });
    holdFocus(state, uid, "fire_staff", ["dragons_breath"]);
    const ahead = placeMob(state, [0, 0, 3]);
    const edge = placeMob(state, [1.5, 0, 4]);
    const beside = placeMob(state, [4, 0, 1]);
    const beyond = placeMob(state, [0, 0, 9]);
    const behind = placeMob(state, [0, 0, -3]);
    builder.applyCastSpell(castFromFirstSlot(uid, "dragons_breath"));
    expect(state.mobs[ahead.mob_id]!.health).toBeCloseTo(500 - 22, 6);
    expect(state.mobs[edge.mob_id]!.health).toBeCloseTo(500 - 22, 6);
    expect(hasStatusEffect(state.mobs[ahead.mob_id]!.status_effects, "burning")).toBeTrue();
    for (const spared of [beside, beyond, behind]) {
      expect(state.mobs[spared.mob_id]!.health).toBe(500);
    }
    const effect = builder.drainCombatLog().find((entry) => entry.kind === "spellEffect");
    expect(effect?.kind === "spellEffect" ? effect.path : []).toHaveLength(2);
    expect(effect?.kind === "spellEffect" ? effect.targets : []).toHaveLength(2);
    expect(state.player_skills[uid]!.fire_magic!.experience).toBeGreaterThan(0);
  });

  test("is sheltered by a wall", () => {
    const builder = magicBuilder();
    const uid = addMagicPlayer(builder);
    const state = builder.exportState();
    learnSkills(state, uid, "fire_magic", { dragons_breath: 1 });
    holdFocus(state, uid, "fire_staff", ["dragons_breath"]);
    const hidden = placeMob(state, [0, 0, 5]);
    wall(builder, [-1, 0, 1].flatMap((cx) => [0, 1, 2, 3].map((cy): BlockCellPosition => [cx, cy, 3])));
    builder.applyCastSpell(castFromFirstSlot(uid, "dragons_breath"));
    expect(state.mobs[hidden.mob_id]!.health).toBe(500);
  });
});

describe("Tidal Wave and Fissure (more cones)", () => {
  test("the wave throws what it strikes back away from the caster", () => {
    const builder = magicBuilder();
    const uid = addMagicPlayer(builder);
    const state = builder.exportState();
    learnSkills(state, uid, "water_magic", { tidal_wave: 1 });
    holdFocus(state, uid, "water_staff", ["tidal_wave"]);
    const mob = placeMob(state, [2, 0, 4]);
    builder.applyCastSpell(castFromFirstSlot(uid, "tidal_wave"));
    const [x, , z] = state.mobs[mob.mob_id]!.position;
    expect(Math.hypot(x, z)).toBeCloseTo(Math.hypot(2, 4) + 4, 3);
    expect(hasStatusEffect(state.mobs[mob.mob_id]!.status_effects, "chilled")).toBeTrue();
  });

  test("the fissure runs narrow and long, miring what stands on the crack", () => {
    const builder = magicBuilder();
    const uid = addMagicPlayer(builder);
    const state = builder.exportState();
    learnSkills(state, uid, "earth_magic", { fissure: 1 });
    holdFocus(state, uid, "earth_staff", ["fissure"]);
    const far = placeMob(state, [0, 0, 10]);
    const aside = placeMob(state, [3, 0, 5]);
    builder.applyCastSpell(castFromFirstSlot(uid, "fissure"));
    expect(state.mobs[far.mob_id]!.health).toBeCloseTo(500 - 38, 6);
    expect(state.mobs[aside.mob_id]!.health).toBe(500);
    const mire = findStatusEffect(state.mobs[far.mob_id]!.status_effects, "mired");
    expect(mire?.magnitude).toBe(0.5);
  });
});

describe("mired", () => {
  test("slows a mob, compounding with a chill, and a binding still holds it", () => {
    const mired: StatusEffectInstance[] = [{ effect_id: "mired", expires_tick: 10, magnitude: 0.5 }];
    const chilled: StatusEffectInstance = { effect_id: "chilled", expires_tick: 10, magnitude: 0.4 };
    const bound: StatusEffectInstance = { effect_id: "bound", expires_tick: 10 };
    expect(getMobMovementMultiplier(mired)).toBeCloseTo(0.5, 6);
    expect(getMobMovementMultiplier([...mired, chilled])).toBeCloseTo(0.3, 6);
    expect(getMobMovementMultiplier([...mired, bound])).toBe(0);
  });
});

describe("Wildfire (a lingering zone)", () => {
  test("pulses once a second for six seconds on everything standing in it, then is gone", () => {
    const builder = magicBuilder();
    const uid = addMagicPlayer(builder);
    const state = builder.exportState();
    learnSkills(state, uid, "fire_magic", { wildfire: 1 });
    holdFocus(state, uid, "fire_staff", ["wildfire"]);
    const inside = placeMob(state, [1, 0, 10]);
    const outside = placeMob(state, [8, 0, 10]);
    builder.applyCastSpell(castFromFirstSlot(uid, "wildfire", 0, pitchAtGround(state, uid, 10)));
    const zones = Object.values(state.spell_zones ?? {});
    expect(zones).toHaveLength(1);
    expect(zones[0]!.position[2]).toBeCloseTo(10, 0);
    // The first pulse lands at once, then one a second
    builder.updateSpellZones();
    expect(state.mobs[inside.mob_id]!.health).toBeCloseTo(500 - 9, 6);
    runZones(builder, ticksPerSecond * 10);
    expect(state.mobs[inside.mob_id]!.health).toBeLessThan(500 - 9 * 6 + 1e-6);
    expect(state.mobs[inside.mob_id]!.health).toBeGreaterThan(500 - 9 * 7);
    expect(state.mobs[outside.mob_id]!.health).toBe(500);
    expect(state.spell_zones).toBeUndefined();
  });

  test("goes with its caster when they leave the world", () => {
    const builder = magicBuilder();
    const uid = addMagicPlayer(builder);
    const state = builder.exportState();
    learnSkills(state, uid, "fire_magic", { wildfire: 1 });
    holdFocus(state, uid, "fire_staff", ["wildfire"]);
    builder.applyCastSpell(castFromFirstSlot(uid, "wildfire", 0, pitchAtGround(state, uid, 8)));
    expect(Object.keys(state.spell_zones ?? {})).toHaveLength(1);
    state.users = state.users.filter((user) => user !== uid);
    builder.updateSpellZones();
    expect(state.spell_zones).toBeUndefined();
  });
});

describe("Quicksand and the Sacred Grove (more zones)", () => {
  test("quicksand keeps everything wading in it mired, pulse after pulse", () => {
    const builder = magicBuilder();
    const uid = addMagicPlayer(builder);
    const state = builder.exportState();
    learnSkills(state, uid, "earth_magic", { quicksand: 1 });
    holdFocus(state, uid, "earth_staff", ["quicksand"]);
    const mob = placeMob(state, [0, 0, 9]);
    builder.applyCastSpell(castFromFirstSlot(uid, "quicksand", 0, pitchAtGround(state, uid, 9)));
    runZones(builder, ticksPerSecond * 5);
    const mire = findStatusEffect(state.mobs[mob.mob_id]!.status_effects, "mired");
    expect(mire?.magnitude).toBe(0.65);
    expect(mire!.expires_tick).toBeGreaterThan(state.server_tick);
  });

  test("the grove mends every hurt player inside it each second, and nobody outside", () => {
    const builder = magicBuilder();
    const uid = addMagicPlayer(builder);
    const friend = addMagicPlayer(builder, [1, 0, 8]);
    const stranger = addMagicPlayer(builder, [12, 0, 8]);
    const state = builder.exportState();
    learnSkills(state, uid, "life_magic", { sacred_grove: 1 });
    holdFocus(state, uid, "healing_staff", ["sacred_grove"]);
    for (const player of [friend, stranger]) {
      state.player_states[player]!.health = 20;
    }
    builder.applyCastSpell(castFromFirstSlot(uid, "sacred_grove", 0, pitchAtGround(state, uid, 8)));
    builder.updateSpellZones();
    runZones(builder, ticksPerSecond * 2);
    expect(state.player_states[friend]!.health).toBeCloseTo(20 + 6 * 3, 6);
    expect(state.player_states[stranger]!.health).toBe(20);
    expect(state.player_skills[uid]!.life_magic!.experience).toBeGreaterThan(0);
  });
});

describe("Gravity Well (a strike that pulls)", () => {
  test("drags every mob round the point in towards it, short of it, and holds it there", () => {
    const builder = magicBuilder();
    const uid = addMagicPlayer(builder);
    const state = builder.exportState();
    learnSkills(state, uid, "arcane_magic", { gravity_well: 1 });
    holdFocus(state, uid, "mage_wand", ["gravity_well"]);
    builder.applyCastSpell(castFromFirstSlot(uid, "gravity_well", 0, pitchAtGround(state, uid, 12)));
    // Mobs set down after the aim found the ground; cast again once ready
    const point = builder.drainCombatLog().find((entry) => entry.kind === "spellEffect");
    const centre: [number, number, number] = point?.kind === "spellEffect" ? point.position : [0, 0, 12];
    // Both off the line of the aim, so it still lands on the ground
    const far = placeMob(state, [centre[0] + 5, 0, centre[2]]);
    const near = placeMob(state, [centre[0] - 2, 0, centre[2]]);
    delete state.player_states[uid]!.spell_recast_ticks;
    state.player_states[uid]!.cast_ready_tick = 0;
    builder.applyCastSpell(castFromFirstSlot(uid, "gravity_well", 0, pitchAtGround(state, uid, 12)));
    const farNow = state.mobs[far.mob_id]!.position;
    expect(Math.hypot(farNow[0] - centre[0], farNow[2] - centre[2])).toBeCloseTo(5 - 3.5, 2);
    const nearNow = state.mobs[near.mob_id]!.position;
    expect(Math.hypot(nearNow[0] - centre[0], nearNow[2] - centre[2])).toBeCloseTo(PULL_STOP_DISTANCE, 2);
    expect(hasStatusEffect(state.mobs[far.mob_id]!.status_effects, "bound")).toBeTrue();
  });
});

describe("Starfall and Hailstorm (barrages from the sky)", () => {
  // Every drop of a barrage cast in the builder straight onto its point
  // (no scatter, no stagger), so what it strikes is certain
  afterEach(() => {
    (Math.random as unknown as { mockRestore?: () => void }).mockRestore?.();
  });
  const dropStraightOntoThePoint = (): void => {
    spyOn(Math, "random").mockReturnValue(0);
  };

  test("a barrage's plan lands every drop within the radius, from at least its height, slanting alike", () => {
    let seed = 7;
    const random = (): number => {
      seed = (seed * 16807) % 2147483647;
      return seed / 2147483647;
    };
    const drops = planSkyBarrage([5, 2, 5], { count: 20, radius: 4, height: 10, stagger_height: 6 }, random);
    expect(drops).toHaveLength(20);
    for (const drop of drops) {
      const land = drop.start.map((value, axis) => value + drop.direction[axis]! * drop.distance);
      expect(Math.hypot(land[0]! - 5, land[2]! - 5)).toBeLessThanOrEqual(4 + 1e-9);
      expect(drop.start[1] - 2).toBeGreaterThanOrEqual(10);
      expect(drop.start[1] - 2).toBeLessThanOrEqual(16.2);
      expect(Math.acos(-drop.direction[1])).toBeCloseTo(SKY_BARRAGE_SLANT, 9);
      expect(drop.direction).toEqual(drops[0]!.direction);
    }
  });

  test("Starfall drops its stars over the point, and they strike what stands there", () => {
    const builder = magicBuilder();
    const uid = addMagicPlayer(builder);
    const state = builder.exportState();
    learnSkills(state, uid, "arcane_magic", { starfall: 1 });
    holdFocus(state, uid, "mage_wand", ["starfall"]);
    const spell = getSpellDefinition("starfall");
    if (spell.effect.kind !== "sky_barrage") throw new Error("Starfall is a barrage");
    const mob = placeMob(state, [0, 0, 14]);
    dropStraightOntoThePoint();
    builder.applyCastSpell(castFromFirstSlot(uid, "starfall", 0, pitchAtGround(state, uid, 14)));
    const stars = Object.values(state.projectiles);
    expect(stars).toHaveLength(spell.effect.count);
    for (const star of stars) {
      expect(star.projectile_type_id).toBe("falling_star");
      expect(star.position[1]).toBeGreaterThanOrEqual(spell.effect.height);
      expect(star.velocity[1]).toBeLessThan(0);
    }
    runProjectiles(builder, ticksPerSecond * 3);
    expect(Object.keys(state.projectiles)).toHaveLength(0);
    expect(state.mobs[mob.mob_id]!.health).toBeLessThan(500);
    expect(state.player_skills[uid]!.arcane_magic!.experience).toBeGreaterThan(0);
  });

  test("under a roof the hail falls from the ceiling, and it numbs what it strikes", () => {
    const builder = magicBuilder();
    const uid = addMagicPlayer(builder);
    const state = builder.exportState();
    learnSkills(state, uid, "frost_magic", { hailstorm: 1 });
    holdFocus(state, uid, "frost_wand", ["hailstorm"]);
    const roof: BlockCellPosition[] = [];
    for (let x = -12; x <= 12; x++) {
      for (let z = -4; z <= 22; z++) roof.push([x, 5, z]);
    }
    wall(builder, roof);
    placeMob(state, [0, 0, 8]);
    dropStraightOntoThePoint();
    builder.applyCastSpell(castFromFirstSlot(uid, "hailstorm", 0, pitchAtGround(state, uid, 8)));
    const hail = Object.values(state.projectiles);
    expect(hail.length).toBeGreaterThan(0);
    for (const stone of hail) {
      expect(stone.position[1]).toBeLessThan(5);
    }
    runProjectiles(builder, ticksPerSecond * 2);
    const struck = Object.values(state.mobs).find((mob) => mob.health < 500);
    expect(struck).toBeDefined();
    expect(hasStatusEffect(struck!.status_effects, "chilled")).toBeTrue();
  });
});

describe("Storm Step (a blink that strikes)", () => {
  test("streaks the caster along their aim, cutting every mob on the way and none beside it", () => {
    const builder = magicBuilder();
    const uid = addMagicPlayer(builder);
    const state = builder.exportState();
    learnSkills(state, uid, "wind_magic", { storm_step: 1 });
    holdFocus(state, uid, "wind_staff", ["storm_step"]);
    const onPath = placeMob(state, [0.5, 0, 4]);
    const aside = placeMob(state, [5, 0, 4]);
    builder.applyCastSpell(castFromFirstSlot(uid, "storm_step"));
    expect(state.player_positions[uid]!.position[2]).toBeGreaterThan(4);
    expect(state.mobs[onPath.mob_id]!.health).toBeCloseTo(500 - 24, 6);
    expect(state.mobs[aside.mob_id]!.health).toBe(500);
    const effect = builder.drainCombatLog().find((entry) => entry.kind === "spellEffect");
    expect(effect?.kind === "spellEffect" ? effect.targets : []).toHaveLength(2);
  });
});

describe("Entangling Roots and Battle Hymn", () => {
  test("roots hold everything round the aimed point fast", () => {
    const builder = magicBuilder();
    const uid = addMagicPlayer(builder);
    const state = builder.exportState();
    learnSkills(state, uid, "life_magic", { entangling_roots: 1 });
    holdFocus(state, uid, "healing_staff", ["entangling_roots"]);
    const mob = placeMob(state, [0, 0, 10]);
    builder.applyCastSpell(castFromFirstSlot(uid, "entangling_roots", 0, pitchAtGround(state, uid, 10)));
    expect(hasStatusEffect(state.mobs[mob.mob_id]!.status_effects, "bound")).toBeTrue();
    expect(state.mobs[mob.mob_id]!.health).toBeCloseTo(500 - 10, 6);
  });

  test("the hymn empowers and quickens the caster and their party near them", () => {
    const builder = magicBuilder();
    const uid = addMagicPlayer(builder);
    const friend = addMagicPlayer(builder, [3, 0, 3]);
    const far = addMagicPlayer(builder, [20, 0, 0]);
    const state = builder.exportState();
    for (const member of [uid, friend, far]) {
      setPlayerParty(state, member, "8a1d4f3e-2b6c-4d7e-9f80-1a2b3c4d5e6f");
    }
    learnSkills(state, uid, "enchantment", { battle_hymn: 1 });
    holdFocus(state, uid, "enchanter_wand", ["battle_hymn"]);
    builder.applyCastSpell(castFromFirstSlot(uid, "battle_hymn"));
    for (const player of [uid, friend]) {
      expect(hasStatusEffect(state.player_states[player]!.status_effects, "empowered")).toBeTrue();
      expect(hasStatusEffect(state.player_states[player]!.status_effects, "haste")).toBeTrue();
    }
    expect(state.player_states[far]!.status_effects).toBeUndefined();
  });
});
