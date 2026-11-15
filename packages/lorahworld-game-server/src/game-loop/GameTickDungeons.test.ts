import { describe, expect, test } from "bun:test";
import {
  createDefaultGameState,
  type ILorahworldServerGameState,
  type TDungeonLogEntry,
} from "@lorahworld/common/GameState";
import type {
  AnnounceBlockPlacedEvent,
  AnnounceDungeonStatusEvent,
  AnnounceServerMessageEvent,
  WorldJoinRequest,
} from "@lorahworld/common/SocketEvents";
import type { TPersistedBlockEdit } from "@lorahworld/common/Blocks";
import type { ILogger } from "@lorahworld/common/ILogger";
import { DefaultCharacterAppearance } from "@lorahworld/common/player";
import {
  DUNGEON_GATE_RIFT_HEIGHT,
  DUNGEON_GATE_RIFT_WIDTH,
  getDungeonTypeDefinition,
} from "@lorahworld/common/Dungeons";
import gameTick from "./game-tick";
import ServerConfigLoader from "@/tests/test-config";
import createNoOpGameTickStateBroadcaster from "@/tests/NoOpGameTickStateBroadcaster";

const server_config = ServerConfigLoader.load();

const logger: ILogger = { log: () => {}, verbose: () => {}, warn: console.warn, error: console.error };

const WORLD_ID = "dungeon-ticktesttick";
const UID = "44444444-4444-4444-8444-444444444444";
const GENERATOR = getDungeonTypeDefinition("old_crypt").terrain_generator_id;

function joinRequest(): WorldJoinRequest {
  return {
    type: "join",
    uid: UID,
    character: {
      character_id: crypto.randomUUID(),
      owner_uid: UID,
      name: "dungeon-crawler",
      appearance: DefaultCharacterAppearance,
    },
  };
}

interface IRecorded {
  messages: { message: string; to_uid?: string }[];
  statuses: { event: AnnounceDungeonStatusEvent; to_uid?: string }[];
  placed: AnnounceBlockPlacedEvent[];
  dungeonLog: TDungeonLogEntry[];
  persisted: TPersistedBlockEdit[];
}

function runTicks(
  initial: ILorahworldServerGameState,
  count: number,
  recorded: IRecorded,
  first_inputs: WorldJoinRequest[] = [],
): ILorahworldServerGameState {
  let state = initial;
  for (let i = 0; i < count; i++) {
    state = gameTick({
      state,
      inputs: i === 0 ? first_inputs : [],
      server_config,
      world_id: WORLD_ID,
      terrain_generator: GENERATOR,
      world_time_epoch_ms: Date.now(),
      broadcaster: createNoOpGameTickStateBroadcaster({
        serverMessage: (event: AnnounceServerMessageEvent, to_uid?: string) =>
          recorded.messages.push({ message: event.message, ...(to_uid ? { to_uid } : {}) }),
        dungeonStatus: (event: AnnounceDungeonStatusEvent, to_uid?: string) =>
          recorded.statuses.push({ event, ...(to_uid ? { to_uid } : {}) }),
        blockPlaced: (event: AnnounceBlockPlacedEvent) => recorded.placed.push(event),
      }),
      hooks: {
        onDungeonLog: (entries) => recorded.dungeonLog.push(...entries),
        onBlockEditsApplied: (edits) => recorded.persisted.push(...edits),
      },
      logger,
    }).state;
  }
  return state;
}

function freshRecord(): IRecorded {
  return { messages: [], statuses: [], placed: [], dungeonLog: [], persisted: [] };
}

describe("Game ticks in a dungeon world", () => {
  test("an arriving adventurer is greeted, the roster is posted, and clearing it opens the way out", () => {
    const initial = createDefaultGameState(WORLD_ID, {
      terrain_generator: GENERATOR,
      mob_despawning: "never",
      atmosphere: "cavern",
      dungeon: {
        dungeon_type_id: "old_crypt",
        return_world_id: "lorahworld",
        return_position: [3.5, 0, 9.5],
        slain_spawn_ids: [],
        cleared: false,
      },
    });
    const recorded = freshRecord();
    let state = runTicks(initial, server_config.respawn_time + 3, recorded, [joinRequest()]);

    // Greeted on arrival, privately, with where they are and the dungeon's status
    expect(recorded.messages[0]).toMatchObject({ to_uid: UID });
    expect(recorded.messages[0]!.message).toContain("The Old Crypt");
    expect(recorded.statuses[0]).toMatchObject({
      to_uid: UID,
      event: { world: WORLD_ID, dungeon_type_id: "old_crypt", monsters_slain: 0, cleared: false },
    });
    const total: number = recorded.statuses[0]!.event.monsters_total;
    // The streamed-in halls have their monsters
    const roster = Object.values(state.mobs).filter((mob) => mob.dungeon_spawn_id !== undefined);
    expect(roster.length).toBeGreaterThan(0);

    // Every monster falls (the whole map is streamed by now, so all are posted)
    const fresh = freshRecord();
    for (let i = 0; i < 5 && state.dungeon!.posted_spawn_ids.length < total; i++) {
      state = runTicks(state, 1, fresh);
    }
    for (const mob of Object.values(state.mobs)) {
      delete state.mobs[mob.mob_id];
    }
    const clearing = freshRecord();
    state = runTicks(state, 1, clearing);

    expect(state.dungeon!.cleared).toBe(true);
    expect(clearing.dungeonLog).toContainEqual({
      kind: "dungeonProgress",
      progress: {
        slain_spawn_ids: Array.from({ length: total }, (_, index) => index),
        cleared: true,
      },
    });
    expect(clearing.statuses).toEqual([
      {
        event: expect.objectContaining({ monsters_slain: total, monsters_total: total, cleared: true }),
      },
    ]);
    expect(clearing.messages.some(({ message, to_uid }) => to_uid === undefined && message.includes("cleared"))).toBe(
      true,
    );
    // The arch rises for everyone, but never reaches the database
    const rifts = clearing.placed.filter((event) => event.block.block_type === "DUNGEON_PORTAL");
    expect(rifts).toHaveLength(DUNGEON_GATE_RIFT_WIDTH * DUNGEON_GATE_RIFT_HEIGHT);
    expect(rifts.every((event) => event.by_uid === null && event.block.portal_destination === "lorahworld")).toBe(
      true,
    );
    expect(clearing.persisted).toEqual([]);
  });
});
