// Status effects at work in the simulation: what a barrier, stoneskin,
// empowerment, concealment and clarity do for a player, what binding and
// chilling do to a mob, and effects wearing off.

import { describe, expect, test } from "bun:test";
import { secondsToTicks } from "@/Combat/combat-constants";
import type { TCombatLogEntry } from "@/Combat/CombatLogEntry";
import type { ClientControlsInput } from "@/ClientControlsInput";
import { MANA_REGEN_PER_SECOND } from "@/Combat/combat-constants";
import {
  MAGIC_TEST_CONFIG as config,
  addMagicPlayer,
  magicBuilder,
  placeMob,
} from "@/tests/magic-test-world";
import type { LorahworldServerGameStateBuilder } from "./game-state-builder";
import { damageMob, damagePlayer } from "./simulation/apply-damage";

const ticks = (seconds: number): number => secondsToTicks(seconds, config.tickrate);

function damageOpts(builder: LorahworldServerGameStateBuilder) {
  const log: TCombatLogEntry[] = [];
  return { opts: { state: builder.exportState(), log: (entry: TCombatLogEntry) => log.push(entry) }, log };
}

describe("buffs at work", () => {
  test("a barrier takes hits whole until it breaks, and logs nothing for a hit it soaked up", () => {
    const builder = magicBuilder();
    const uid = addMagicPlayer(builder);
    const state = builder.exportState();
    state.player_states[uid]!.status_effects = [
      { effect_id: "barrier", expires_tick: state.server_tick + 400, magnitude: 30 },
    ];
    const { opts, log } = damageOpts(builder);
    damagePlayer(opts, uid, 20, { kind: "player", uid: crypto.randomUUID() });
    expect(state.player_states[uid]!.health).toBe(config.max_health);
    expect(log).toHaveLength(0);
    damagePlayer(opts, uid, 25, { kind: "player", uid: crypto.randomUUID() });
    expect(state.player_states[uid]!.health).toBe(config.max_health - 15);
    expect(state.player_states[uid]!.status_effects).toBeUndefined();
    expect(log).toEqual([expect.objectContaining({ kind: "entityDamaged", amount: 15 })]);
  });

  test("stoneskin softens every hit taken", () => {
    const builder = magicBuilder();
    const uid = addMagicPlayer(builder);
    const state = builder.exportState();
    state.player_states[uid]!.status_effects = [
      { effect_id: "stoneskin", expires_tick: state.server_tick + 400, magnitude: 0.35 },
    ];
    const { opts } = damageOpts(builder);
    damagePlayer(opts, uid, 20, { kind: "player", uid: crypto.randomUUID() });
    expect(state.player_states[uid]!.health).toBeCloseTo(config.max_health - 13, 6);
  });

  test("an empowered player hits harder, mobs and players alike — but never wounds themselves harder", () => {
    const builder = magicBuilder();
    const uid = addMagicPlayer(builder);
    const other = addMagicPlayer(builder, [3, 0, 0]);
    const state = builder.exportState();
    state.player_states[uid]!.status_effects = [
      { effect_id: "empowered", expires_tick: state.server_tick + 400, magnitude: 0.25 },
    ];
    const mob = placeMob(state, [0, 0, 3]);
    const { opts } = damageOpts(builder);
    damageMob(opts, mob.mob_id, 20, { kind: "player", uid });
    expect(state.mobs[mob.mob_id]!.health).toBe(500 - 25);
    damagePlayer(opts, other, 20, { kind: "player", uid });
    expect(state.player_states[other]!.health).toBe(config.max_health - 25);
    damagePlayer(opts, uid, 20, { kind: "player", uid });
    expect(state.player_states[uid]!.health).toBe(config.max_health - 20);
  });

  test("monsters cannot sense a concealed player — until that player wounds one", () => {
    const builder = magicBuilder();
    const uid = addMagicPlayer(builder);
    const state = builder.exportState();
    state.player_states[uid]!.status_effects = [
      { effect_id: "concealed", expires_tick: state.server_tick + 4000 },
    ];
    const slime = placeMob(state, [0, 0, 4]);
    builder.updateMobs();
    expect(state.mobs[slime.mob_id]!.target_uid).toBeUndefined();

    const { opts } = damageOpts(builder);
    damageMob(opts, slime.mob_id, 1, { kind: "player", uid });
    expect(state.player_states[uid]!.status_effects).toBeUndefined();
    builder.updateMobs();
    expect(state.mobs[slime.mob_id]!.target_uid).toBe(uid);
  });

  test("clarity quickens mana regeneration threefold", () => {
    const builder = magicBuilder();
    const uid = addMagicPlayer(builder);
    const state = builder.exportState();
    const player = state.player_states[uid]!;
    player.mana = 0;
    builder.regenerateMana();
    const plain = player.mana;
    expect(plain).toBeCloseTo(MANA_REGEN_PER_SECOND / config.tickrate, 9);
    player.mana = 0;
    player.status_effects = [{ effect_id: "clarity", expires_tick: state.server_tick + 400, magnitude: 2 }];
    builder.regenerateMana();
    expect(player.mana).toBeCloseTo(plain * 3, 9);
  });

  test("effects wear off at their tick, on players and mobs", () => {
    const builder = magicBuilder();
    const uid = addMagicPlayer(builder);
    const state = builder.exportState();
    const mob = placeMob(state, [0, 0, 20]);
    state.player_states[uid]!.status_effects = [
      { effect_id: "haste", expires_tick: state.server_tick + 5 },
      { effect_id: "lumen", expires_tick: state.server_tick + 50 },
    ];
    mob.status_effects = [{ effect_id: "chilled", expires_tick: state.server_tick + 5 }];
    state.server_tick += 5;
    builder.advanceStatusEffects();
    expect(state.player_states[uid]!.status_effects).toEqual([
      { effect_id: "lumen", expires_tick: state.server_tick + 45 },
    ]);
    expect(state.mobs[mob.mob_id]!.status_effects).toBeUndefined();
  });

  test("haste carries a player farther in the builder's own movement step", () => {
    const run = (hasted: boolean): number => {
      const builder = magicBuilder();
      const uid = addMagicPlayer(builder);
      const state = builder.exportState();
      if (hasted) {
        state.player_states[uid]!.status_effects = [
          { effect_id: "haste", expires_tick: 1_000_000, magnitude: 0.35 },
        ];
      }
      const forward: ClientControlsInput = {
        type: "input",
        moveForward: true,
        moveBackward: false,
        moveLeft: false,
        moveRight: false,
        jump: false,
        sprint: false,
        crouch: false,
        cameraYaw: Math.PI,
        sequence: 1,
        timestamp: 1,
        uid,
        socket_id: "socket",
      };
      state.latest_player_inputs = { [uid]: forward };
      for (let i = 0; i < ticks(2); i++) {
        builder.updatePlayerPositions();
        state.server_tick += 1;
      }
      const [x, , z] = state.player_positions[uid]!.position;
      return Math.hypot(x, z);
    };
    expect(run(true) / run(false)).toBeCloseTo(1.35, 1);
  });
});

describe("debuffs at work", () => {
  test("a bound mob neither moves nor attacks; a chilled one drags its feet", () => {
    const builder = magicBuilder();
    const uid = addMagicPlayer(builder);
    const state = builder.exportState();
    const bound = placeMob(state, [1, 0, 0]);
    bound.status_effects = [{ effect_id: "bound", expires_tick: state.server_tick + 400 }];
    const chilled = placeMob(state, [0, 0, 8]);
    chilled.status_effects = [{ effect_id: "chilled", expires_tick: state.server_tick + 400, magnitude: 0.5 }];
    const free = placeMob(state, [0, 0, -8]);
    builder.updateMobs();
    expect(state.mobs[bound.mob_id]!.position).toEqual([1, 0, 0]);
    expect(state.player_states[uid]!.health).toBe(config.max_health);
    const moved = (id: string, from: [number, number, number]) =>
      Math.hypot(state.mobs[id]!.position[0] - from[0], state.mobs[id]!.position[2] - from[2]);
    expect(moved(chilled.mob_id, [0, 0, 8])).toBeCloseTo(moved(free.mob_id, [0, 0, -8]) * 0.5, 6);
  });
});
