import { describe, expect, it } from "bun:test";
import MockServerConfig from "@/tests/MockServerConfig";
import logger from "@/tests/TestsLogger";
import { giveSpellFoci, spellFocusSlot } from "@/tests/giveSpellFoci";
import giveInventoryItem from "@/tests/giveInventoryItem";
import LorahworldServerGameStateBuilder from "./game-state-builder";
import type { WorldJoinRequest } from "@/SocketEvents/JoinGameRequest";
import type { ClientControlsInput } from "@/ClientControlsInput";
import { DefaultCharacterAppearance } from "@/player";
import { getMobTypeDefinition } from "@/Combat/MobType";
import { createInventoryItem } from "@/Inventory/createInventoryItem";
import { createWorldBlock } from "@/Blocks/Block";
import { getWorldBlock, setWorldBlock } from "@/Blocks/WorldBlockData";
import { MIDNIGHT_PHASE } from "@/WorldTime";
import type { GameModeId } from "@/GameModes";
import { createSpawnedMob } from "./simulation/create-spawned-mob";
import { detectPortalContacts } from "./simulation/detect-portal-contacts";
import { getPlayerGameMode } from "./simulation/apply-admin-set-game-mode";
import { isAdminPlayerCommand, type ISetGameModeCommand } from "./admin-player-commands";
import { isValidGameState } from "./is-valid-game-state";

const SPECTATOR = "11111111-1111-4111-8111-111111111111";
const PLAYER = "22222222-2222-4222-8222-222222222222";
const STRANGER = "33333333-3333-4333-8333-333333333333";
const config = MockServerConfig;

const gameMode = (game_mode: GameModeId, uid: string = SPECTATOR): ISetGameModeCommand => ({
  type: "setGameMode",
  request_id: `mode-${game_mode}`,
  uid,
  game_mode,
});

function join(
  builder: LorahworldServerGameStateBuilder,
  uid: string,
  position: [number, number, number],
  extra: Partial<WorldJoinRequest> = {},
): void {
  builder.joinGame({
    type: "join",
    uid,
    character: {
      character_id: crypto.randomUUID(),
      owner_uid: uid,
      name: `p${uid.slice(0, 6)}`,
      appearance: DefaultCharacterAppearance,
    },
    ...extra,
  });
  builder.spawnPlayerImmediate(uid);
  builder.exportState().player_positions[uid]!.position = position;
}

/** A spectator at `at` (and, if asked, a survival player at `player_at`). */
function world(
  at: [number, number, number] = [0.5, 0, 0.5],
  player_at?: [number, number, number],
): LorahworldServerGameStateBuilder {
  const builder = LorahworldServerGameStateBuilder.defaultGameStateBuilder({
    world_id: "example",
    config,
    logger,
  }) as LorahworldServerGameStateBuilder;
  join(builder, SPECTATOR, at, { game_mode: "spectator" });
  if (player_at) {
    join(builder, PLAYER, player_at);
  }
  return builder;
}

function forward(uid: string, sequence: number): ClientControlsInput {
  return {
    type: "input",
    moveForward: true,
    moveBackward: false,
    moveLeft: false,
    moveRight: false,
    jump: false,
    crouch: false,
    sprint: false,
    cameraYaw: 0,
    sequence,
    timestamp: sequence,
    uid,
    socket_id: "socket",
  };
}

describe("switching game modes", () => {
  it("is an admin player command, answered with the mode before", () => {
    expect(isAdminPlayerCommand(gameMode("spectator"))).toBeTrue();
    const builder = world();
    builder.applySetGameMode(gameMode("spectator"));
    builder.applySetGameMode(gameMode("survival"));
    expect(builder.drainAdminPlayerCommandResults()).toEqual([
      { request_id: "mode-spectator", ok: true, type: "setGameMode", uid: SPECTATOR, game_mode: "spectator", previous: "spectator" },
      { request_id: "mode-survival", ok: true, type: "setGameMode", uid: SPECTATOR, game_mode: "survival", previous: "spectator" },
    ]);
    expect(getPlayerGameMode(builder.exportState(), SPECTATOR)).toBe("survival");
    expect(builder.exportState().player_game_modes?.[SPECTATOR]).toBeUndefined();
  });

  it("comes with a player who joins in it, and goes when they leave", () => {
    const builder = world();
    expect(getPlayerGameMode(builder.exportState(), SPECTATOR)).toBe("spectator");
    expect(builder.canPlayerInteract(SPECTATOR)).toBeFalse();
    expect(isValidGameState(builder.exportState())).toBeTrue();
    builder.leaveGame(SPECTATOR);
    expect(getPlayerGameMode(builder.exportState(), SPECTATOR)).toBe("survival");
  });

  it("refuses a player who is not in the world", () => {
    const builder = world();
    builder.applySetGameMode(gameMode("spectator", STRANGER));
    expect(builder.drainAdminPlayerCommandResults()).toEqual([
      { request_id: "mode-spectator", ok: false, code: "not_in_world" },
    ]);
  });

  it("lets go of a break in progress, lowers the bow and forgets the held breath", () => {
    const builder = world([0.5, 0, 0.5], [3.5, 0, 0.5]);
    const state = builder.exportState();
    state.block_breaking[PLAYER] = { position: [4, 0, 0], inventory_slot: 0, progress_ticks: 3 };
    state.player_states[PLAYER]!.bow_draw = { bow_id: "hunting_bow", inventory_slot: 0, started_tick: 0 };
    state.player_states[PLAYER]!.breath = 3;
    builder.applySetGameMode(gameMode("spectator", PLAYER));
    expect(state.block_breaking[PLAYER]).toBeUndefined();
    expect(builder.drainBlockEdits()).toEqual([
      { kind: "blockBreakingStopped", position: [4, 0, 0], by_uid: PLAYER },
    ]);
    expect(state.player_states[PLAYER]!.bow_draw).toBeUndefined();
    expect(state.player_states[PLAYER]!.breath).toBeUndefined();
  });

  it("sets a flier landing inside a block down on top of it, at rest", () => {
    const builder = world([0.5, 0.2, 0.5]);
    const state = builder.exportState();
    setWorldBlock(state.blocks, createWorldBlock("STONE", [0, 0, 0]), config.chunk_size);
    state.player_positions[SPECTATOR]!.velocity = [4, 2, 0];
    builder.applySetGameMode(gameMode("survival"));
    expect(state.player_positions[SPECTATOR]!.position).toEqual([0.5, 1, 0.5]);
    expect(state.player_positions[SPECTATOR]!.velocity).toEqual([0, 0, 0]);
  });
});

describe("a spectator", () => {
  it("flies through the blocks a walker stops at", () => {
    const builder = world([0.5, 0, 0.5], [6.5, 0, 0.5]);
    const state = builder.exportState();
    for (const x of [0, 6]) {
      for (let y = 0; y < 4; y++) {
        setWorldBlock(state.blocks, createWorldBlock("STONE", [x, y, 2]), config.chunk_size);
      }
    }
    for (let tick = 0; tick < config.tickrate; tick++) {
      builder.setLatestPlayerInputs(new Map([
        [SPECTATOR, forward(SPECTATOR, tick)],
        [PLAYER, forward(PLAYER, tick)],
      ]));
      builder.updatePlayerPositions();
      state.server_tick += 1;
    }
    expect(state.player_positions[SPECTATOR]!.position[2]).toBeGreaterThan(4);
    expect(state.player_positions[PLAYER]!.position[2]).toBeLessThan(2);
  });

  it("is neither hurt nor hunted by a monster at their side", () => {
    const builder = world();
    const state = builder.exportState();
    const goblin = createSpawnedMob({
      definition: getMobTypeDefinition("goblin"),
      position: [1.5, 0, 0.5],
      facing_yaw: 0,
      server_tick: state.server_tick,
    });
    state.mobs[goblin.mob_id] = goblin;
    for (let tick = 0; tick < 3 * config.tickrate; tick++) {
      builder.updateMobs();
      state.server_tick += 1;
    }
    expect(state.player_states[SPECTATOR]!.health).toBe(state.player_states[SPECTATOR]!.max_health);
    expect(state.mobs[goblin.mob_id]!.target_uid).toBeUndefined();
  });

  it("brings no monsters out round them at night", () => {
    const builder = world();
    const state = builder.exportState();
    state.daylight_cycle = MIDNIGHT_PHASE;
    builder.maybeSpawnMobs();
    state.server_tick = state.next_mob_spawn_tick ?? state.server_tick;
    builder.maybeSpawnMobs();
    expect(Object.keys(state.mobs)).toHaveLength(0);
  });

  it("is passed through by another player's blow and fireball", () => {
    const builder = world([0.5, 0, 2], [0.5, 0, 0.5]);
    const state = builder.exportState();
    giveSpellFoci(state, PLAYER);
    builder.applyMeleeAttack({ type: "meleeAttack", uid: PLAYER, yaw: 0, timestamp: 1 });
    builder.applyCastSpell({
      type: "castSpell",
      uid: PLAYER,
      spell_id: "fireball",
      inventory_slot: spellFocusSlot("fireball"),
      yaw: 0,
      pitch: 0,
      timestamp: 1,
    });
    for (let tick = 0; tick < config.tickrate; tick++) {
      builder.updateProjectiles();
    }
    expect(state.player_states[SPECTATOR]!.health).toBe(state.player_states[SPECTATOR]!.max_health);
    expect(
      builder.drainCombatLog().filter(
        (entry) => entry.kind === "entityDamaged" && entry.target.kind === "player",
      ),
    ).toEqual([]);
  });

  it("picks up nothing they fly over", () => {
    const builder = world();
    const state = builder.exportState();
    const dropped_item_id = crypto.randomUUID();
    state.dropped_items[dropped_item_id] = {
      dropped_item_id,
      item: createInventoryItem("dirt_block", 1, 1),
      position: [0.5, 0, 0.5],
      velocity: [0, 0, 0],
      resting: true,
      dropped_at_tick: 0,
      pickup_ready_tick: 0,
      expires_at_tick: 1_000_000,
    };
    builder.updateDroppedItems();
    expect(state.dropped_items[dropped_item_id]).toBeDefined();
  });

  it("keeps no block out of the space they fly in", () => {
    const builder = world([3.5, 0, 0.5], [0.5, 0, 0.5]);
    giveInventoryItem(builder.exportState(), PLAYER, "dirt_block", 4, 0);
    builder.applyPlaceBlock({
      type: "placeBlock",
      uid: PLAYER,
      position: [3, 0, 0],
      block_type: "DIRT",
      inventory_slot: 0,
      timestamp: 1,
    });
    expect(getWorldBlock(builder.exportState().blocks, [3, 0, 0])?.block_type).toBe("DIRT");
  });

  it("flies through portals without being taken", () => {
    const builder = world();
    const state = builder.exportState();
    setWorldBlock(
      state.blocks,
      createWorldBlock("PORTAL", [0, 0, 0], { portal_destination: "far_realm" }),
      config.chunk_size,
    );
    expect(detectPortalContacts(state)).toEqual([]);
    builder.applySetGameMode(gameMode("survival"));
    expect(detectPortalContacts(state)).toEqual([
      { uid: SPECTATOR, destination_world_id: "far_realm" },
    ]);
  });
});
