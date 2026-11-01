import { describe, expect, test } from "bun:test";
import {
  createDefaultGameState,
  type ILorahworldServerGameState,
  type IPortalContact,
} from "@lorahworld/common/GameState";
import type {
  AnnounceServerMessageEvent,
  AnnounceTutorialStatusEvent,
  WorldJoinRequest,
} from "@lorahworld/common/SocketEvents";
import type { ILogger } from "@lorahworld/common/ILogger";
import { DefaultCharacterAppearance } from "@lorahworld/common/player";
import { countItemsOfType, createEmptyInventorySlots } from "@lorahworld/common/Inventory";
import { createDefaultPlayerStats } from "@lorahworld/common/PlayerStats";
import {
  VALLEY_AREAS,
  TUTORIAL_TERRAIN_GENERATOR_ID,
  TUTORIAL_WORLD_ID,
  TUTORIAL_WORLD_ROW_SETTINGS,
  getTutorialLayout,
  tutorialCellFloorCentre,
  valleyGroundHeight,
} from "@lorahworld/common/Tutorial";
import { TerrainMap } from "@lorahworld/common/Terrain";
import ChunkCoordinates from "@lorahworld/common/ChunkCoordinates";
import { resolveTerrainGenerator } from "@lorahworld/common/ChunkTerrainGenerator";
import gameTick from "./game-tick";
import { TUTORIAL_GREETING } from "./broadcast-tutorial";
import ServerConfigLoader from "@/utils/config";
import createNoOpGameTickStateBroadcaster from "@/tests/NoOpGameTickStateBroadcaster";

const server_config = ServerConfigLoader.load();

const logger: ILogger = { log: () => {}, verbose: () => {}, warn: console.warn, error: console.error };

const UID = "55555555-5555-4555-8555-555555555555";

function joinRequest(extra: Partial<WorldJoinRequest> = {}): WorldJoinRequest {
  return {
    type: "join",
    uid: UID,
    character: {
      character_id: crypto.randomUUID(),
      owner_uid: UID,
      name: "trainee",
      appearance: DefaultCharacterAppearance,
    },
    ...extra,
  };
}

interface IRecorded {
  messages: { message: string; to_uid?: string }[];
  statuses: { event: AnnounceTutorialStatusEvent; to_uid: string }[];
  contacts: IPortalContact[];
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
      world_id: TUTORIAL_WORLD_ID,
      terrain_generator: TUTORIAL_TERRAIN_GENERATOR_ID,
      world_time_epoch_ms: Date.now(),
      broadcaster: createNoOpGameTickStateBroadcaster({
        serverMessage: (event: AnnounceServerMessageEvent, to_uid?: string) =>
          recorded.messages.push({ message: event.message, ...(to_uid ? { to_uid } : {}) }),
        tutorialStatus: (event: AnnounceTutorialStatusEvent, to_uid: string) =>
          recorded.statuses.push({ event, to_uid }),
      }),
      hooks: {
        onPortalContacts: (contacts) => recorded.contacts.push(...contacts),
      },
      logger,
    }).state;
  }
  return state;
}

/**
 * Stream in the chunks round a point — what walking there does (a player
 * teleported between ticks crosses no chunk border the loop would notice).
 */
function streamAround(state: ILorahworldServerGameState, x: number, z: number): void {
  const size: number = server_config.chunk_size;
  const map = new TerrainMap(state.world, state.terrain, server_config, {
    blocks: state.blocks,
    generator: resolveTerrainGenerator(TUTORIAL_TERRAIN_GENERATOR_ID),
  });
  for (let dx = -2; dx <= 2; dx++) {
    for (let dz = -2; dz <= 2; dz++) {
      map.loadChunkTerrains(
        new ChunkCoordinates({ chunk_x: Math.floor(x / size) + dx, chunk_y: Math.floor(z / size) + dz, chunk_size: size }),
      );
    }
  }
  state.terrain = map.data;
}

function freshRecord(): IRecorded {
  return { messages: [], statuses: [], contacts: [] };
}

function tutorialState(): ILorahworldServerGameState {
  const settings = TUTORIAL_WORLD_ROW_SETTINGS;
  return createDefaultGameState(TUTORIAL_WORLD_ID, {
    terrain_generator: TUTORIAL_TERRAIN_GENERATOR_ID,
    mob_spawning: settings.mob_spawning,
    mob_despawning: settings.mob_despawning,
    building: settings.building,
    tutorial: { exit_world_id: server_config.default_world_id },
  });
}

describe("Game ticks in the tutorial world", () => {
  test("a newcomer is greeted with their first step, and walked through the vale", () => {
    const recorded = freshRecord();
    let state = runTicks(tutorialState(), server_config.respawn_time + 3, recorded, [joinRequest()]);

    expect(recorded.messages[0]).toEqual({ message: TUTORIAL_GREETING, to_uid: UID });
    expect(recorded.statuses[0]).toMatchObject({
      to_uid: UID,
      event: { type: "tutorialStatus", world: TUTORIAL_WORLD_ID, step_id: "walk", defeated: 0 },
    });
    // The training yard is far off down the valley: nobody stands in it yet
    const dummiesIn = (current: ILorahworldServerGameState) =>
      Object.values(current.mobs).filter((mob) => mob.tutorial_spawn_id !== undefined);
    expect(dummiesIn(state)).toHaveLength(0);

    // Arriving at the armoury finishes the steps up to it and hands the kit out
    const x: number = VALLEY_AREAS.armoury.min_x + 0.5;
    const z: number = VALLEY_AREAS.armoury.min_z + 0.5;
    state.player_positions[UID]!.position = [x, valleyGroundHeight(x, z), z];
    streamAround(state, x, z);
    const armoury = freshRecord();
    state = runTicks(state, 10, armoury);
    expect(armoury.statuses).toEqual([
      expect.objectContaining({ to_uid: UID, event: expect.objectContaining({ step_id: "fight" }) }),
    ]);
    // ...and with the terrace streamed in round them, the dummies stand on their posts
    expect(dummiesIn(state)).toHaveLength(getTutorialLayout().dummies.length);
    expect(armoury.messages.some((line) => line.message.includes("armoury"))).toBe(true);
    expect(countItemsOfType(state.player_inventories[UID]!.slots, "iron_sword")).toBe(1);
  });

  test("the rift out only reports a player whose training is done", () => {
    const recorded = freshRecord();
    let state = runTicks(tutorialState(), server_config.respawn_time + 3, recorded, [joinRequest()]);
    const [rx, , rz] = getTutorialLayout().rift.anchor;
    state.player_positions[UID]!.position = tutorialCellFloorCentre(getTutorialLayout().rift.anchor);
    streamAround(state, rx, rz);
    const early = freshRecord();
    state = runTicks(state, 10, early);
    expect(early.contacts).toEqual([]);
    expect(early.messages.some((line) => line.message.includes("finish your training"))).toBe(true);

    state.tutorial!.progress[UID] = { step_id: "rift", defeated: 0 };
    const done = freshRecord();
    state = runTicks(state, 1, done);
    expect(done.contacts).toEqual([{ uid: UID, destination_world_id: server_config.default_world_id }]);
  });

  test("a returning trainee picks up where they left off", () => {
    const recorded = freshRecord();
    runTicks(tutorialState(), server_config.respawn_time + 3, recorded, [
      joinRequest({
        persisted_state: {
          inventory: { slots: createEmptyInventorySlots() },
          stats: createDefaultPlayerStats(),
          equipment: null,
          skills: null,
          vitals: null,
          location: null,
          tutorial: { step_id: "fight", defeated: 1 },
        },
      }),
    ]);
    expect(recorded.statuses[0]?.event).toMatchObject({ step_id: "fight", defeated: 1 });
  });
});
