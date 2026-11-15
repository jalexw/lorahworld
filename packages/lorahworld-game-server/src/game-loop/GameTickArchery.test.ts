import { describe, expect, test } from "bun:test";
import LorahworldServerGameStateBuilder, {
  createDefaultGameState,
  type ILorahworldServerGameState,
  isValidGameState,
} from "@lorahworld/common/GameState";
import gameTick from "./game-tick";
import ServerConfigLoader from "@/tests/test-config";
import type { ILogger } from "@lorahworld/common/ILogger";
import { DEFAULT_WORLD_ID } from "@lorahworld/common/WorldDefinition";
import createNoOpGameTickStateBroadcaster from "@/tests/NoOpGameTickStateBroadcaster";
import type {
  AnnounceInventoryUpdatedEvent,
  AnnounceProjectileSpawnedEvent,
  AnnounceSkillsUpdatedEvent,
  WorldJoinRequest,
} from "@lorahworld/common/SocketEvents";
import {
  DefaultCharacterAppearance,
  type PersistedCharacterState,
} from "@lorahworld/common/player";
import {
  countItemsOfType,
  createEmptyInventorySlots,
  createInventoryItem,
} from "@lorahworld/common/Inventory";
import { createDefaultPlayerStats } from "@lorahworld/common/PlayerStats";
import { secondsToTicks } from "@lorahworld/common/Combat";
import { ARROW_GRAVITY, BOWS } from "@lorahworld/common/Archery";
import { getExperienceForSkillLevel } from "@lorahworld/common/SkillTrees";

const server_config = ServerConfigLoader.load();
const HUNTING_BOW = BOWS.hunting_bow;

const logger: ILogger = {
  log: () => {},
  verbose: () => {},
  warn: console.warn,
  error: console.error,
};

function joinRequestFor(
  uid: string,
  persisted_state?: PersistedCharacterState | null,
): WorldJoinRequest {
  return {
    type: "join",
    uid,
    character: {
      character_id: crypto.randomUUID(),
      owner_uid: uid,
      name: `archer-${uid.slice(0, 8)}`,
      appearance: DefaultCharacterAppearance,
    },
    ...(persisted_state === undefined ? {} : { persisted_state }),
  };
}

/** A spawned archer at the origin with a hunting bow (slot 0) and arrows (slot 1). */
function stateWithArcher(uid: string, arrows: number): ILorahworldServerGameState {
  const builder = LorahworldServerGameStateBuilder.fromGameState({
    state: createDefaultGameState(DEFAULT_WORLD_ID),
    config: server_config,
    logger,
  });
  builder.joinGame(joinRequestFor(uid));
  builder.spawnPlayerImmediate(uid);
  const state = builder.exportState();
  state.player_positions[uid]!.position = [0, 0, 0];
  const slots = [...state.player_inventories[uid]!.slots];
  slots[0] = createInventoryItem("hunting_bow", 1, 1);
  slots[1] = createInventoryItem("arrow", 1, arrows);
  state.player_inventories[uid] = { slots };
  return state;
}

interface ICaptured {
  projectiles: AnnounceProjectileSpawnedEvent[];
  inventories: { event: AnnounceInventoryUpdatedEvent; to_uid: string }[];
  skills: { event: AnnounceSkillsUpdatedEvent; to_uid: string }[];
}

function capture() {
  const events: ICaptured = { projectiles: [], inventories: [], skills: [] };
  const broadcaster = createNoOpGameTickStateBroadcaster({
    projectileSpawned: (event) => events.projectiles.push(event),
    inventoryUpdated: (event, to_uid) => events.inventories.push({ event, to_uid }),
    skillsUpdated: (event, to_uid) => events.skills.push({ event, to_uid }),
  });
  return { events, broadcaster };
}

function tick(
  state: ILorahworldServerGameState,
  inputs: Parameters<typeof gameTick>[0]["inputs"],
  broadcaster: ReturnType<typeof createNoOpGameTickStateBroadcaster> = createNoOpGameTickStateBroadcaster(),
): ILorahworldServerGameState {
  const result = gameTick({
    state,
    inputs,
    server_config,
    world_id: DEFAULT_WORLD_ID,
    world_time_epoch_ms: Date.now(),
    broadcaster,
    logger,
  });
  expect(isValidGameState(result.state)).toBeTrue();
  return result.state;
}

describe("Game tick archery pipeline", () => {
  test("a drawn and released bow looses an arcing arrow and sends the archer their new inventory", () => {
    const uid = crypto.randomUUID();
    let state = stateWithArcher(uid, 5);
    state = tick(state, [
      { type: "startDrawingBow", uid, inventory_slot: 0, timestamp: Date.now() },
    ]);
    expect(state.player_states[uid]!.bow_draw?.bow_id).toBe("hunting_bow");
    const drawTicks = secondsToTicks(HUNTING_BOW.draw_seconds, server_config.tickrate);
    for (let index = 0; index < drawTicks; index++) {
      state = tick(state, []);
    }
    const { events, broadcaster } = capture();
    state = tick(
      state,
      [{ type: "releaseBow", uid, fire: true, yaw: 0, pitch: 0.3, timestamp: Date.now() }],
      broadcaster,
    );

    expect(state.player_states[uid]!.bow_draw).toBeUndefined();
    expect(events.projectiles).toHaveLength(1);
    const spawned = events.projectiles[0]!;
    expect(spawned.projectile_type_id).toBe("arrow");
    expect(spawned.owner).toEqual({ kind: "player", uid });
    expect(spawned.gravity).toBe(ARROW_GRAVITY);
    expect(countItemsOfType(state.player_inventories[uid]!.slots, "arrow")).toBe(4);
    expect(events.inventories.map((e) => e.to_uid)).toEqual([uid]);
  });

  test("spells still announce straight flight (no gravity on the wire)", () => {
    const uid = crypto.randomUUID();
    const state = stateWithArcher(uid, 1);
    const slots = [...state.player_inventories[uid]!.slots];
    slots[2] = createInventoryItem("fire_staff", 1, 1);
    state.player_inventories[uid] = { slots };
    const { events, broadcaster } = capture();
    tick(
      state,
      [
        {
          type: "castSpell",
          uid,
          spell_id: "fireball",
          inventory_slot: 2,
          yaw: 0,
          pitch: 0.2,
          timestamp: Date.now(),
        },
      ],
      broadcaster,
    );
    expect(events.projectiles).toHaveLength(1);
    expect(events.projectiles[0]!.gravity).toBeUndefined();
  });

  test("a joiner hears their persisted skills, and a point spent comes back to them alone", () => {
    const uid = crypto.randomUUID();
    const skills = {
      archery: { experience: getExperienceForSkillLevel(2), ranks: { steady_draw: 1 } },
    };
    const joined = capture();
    let state = tick(
      createDefaultGameState(DEFAULT_WORLD_ID),
      [
        joinRequestFor(uid, {
          inventory: { slots: createEmptyInventorySlots() },
          stats: createDefaultPlayerStats(),
          equipment: null,
          skills,
          vitals: null,
          location: null,
        }),
      ],
      joined.broadcaster,
    );
    expect(state.player_skills[uid]).toEqual(skills);
    expect(joined.events.skills).toHaveLength(1);
    expect(joined.events.skills[0]!.to_uid).toBe(uid);
    expect(joined.events.skills[0]!.event.skills).toEqual(skills);

    const spent = capture();
    state = tick(
      state,
      [
        {
          type: "spendSkillPoint",
          uid,
          tree_id: "archery",
          skill_id: "steady_draw",
          timestamp: Date.now(),
        },
      ],
      spent.broadcaster,
    );
    expect(state.player_skills[uid]?.archery?.ranks.steady_draw).toBe(2);
    expect(spent.events.skills).toHaveLength(1);
    expect(spent.events.skills[0]!.to_uid).toBe(uid);

    const reset = capture();
    state = tick(
      state,
      [{ type: "resetSkillTree", uid, tree_id: "archery", timestamp: Date.now() }],
      reset.broadcaster,
    );
    expect(state.player_skills[uid]?.archery?.ranks).toEqual({});
    expect(reset.events.skills).toHaveLength(1);
  });

  test("a leaving archer's skills go out with their persisted snapshot", () => {
    const uid = crypto.randomUUID();
    const state = stateWithArcher(uid, 3);
    state.player_skills[uid] = { archery: { experience: 42, ranks: {} } };
    const snapshots: unknown[] = [];
    const result = gameTick({
      state,
      inputs: [{ type: "playerLeft", uid, server_tick: 0 }],
      server_config,
      world_id: DEFAULT_WORLD_ID,
      world_time_epoch_ms: Date.now(),
      broadcaster: createNoOpGameTickStateBroadcaster(),
      logger,
      hooks: {
        onPlayerStateSnapshots: (taken) => snapshots.push(...taken),
      },
    });
    expect(result.state.player_skills[uid]).toBeUndefined();
    expect(snapshots).toHaveLength(1);
    expect(snapshots[0]).toMatchObject({
      uid,
      state: { skills: { archery: { experience: 42, ranks: {} } } },
    });
  });
});
