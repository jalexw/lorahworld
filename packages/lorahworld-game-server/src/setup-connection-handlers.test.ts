import type {
  IWorldInventoryOnDeathController,
  ISetWorldInventoryOnDeathCommandOpts,
  ISetWorldInventoryOnDeathResult,
} from "@/admin/WorldInventoryOnDeathController";
import type {
  IWorldBuildingController,
  ISetWorldBuildingCommandOpts,
  ISetWorldBuildingResult,
} from "@/admin/WorldBuildingController";
import type {
  IWorldPvpController,
  ISetWorldPvpCommandOpts,
  ISetWorldPvpResult,
} from "@/admin/WorldPvpController";
import type {
  IWorldDungeonPortalsController,
  ISetWorldDungeonPortalsCommandOpts,
  ISetWorldDungeonPortalsResult,
} from "@/admin/WorldDungeonPortalsController";
import type {
  SetDungeonPortalsResponse,
  SetInventoryOnDeathResponse,
  SetBuildingResponse,
  SetPvpResponse,
} from "@lorahworld/common/SocketEvents";
import { describe, expect, test } from "bun:test";
import setupConnectionHandlers from "./setup-connection-handlers";
import type { IGameServer } from "@/transport/GameServerTransport";
import type {
  IJoinedCharacterReference,
  TStampedWorldInputKind,
  TStampedWorldInputRequest,
  WorldManager,
} from "@/world/WorldManager";

/** A stamped input the fake WorldManager was asked to forward, by kind. */
type TForwardedInput = {
  [K in TStampedWorldInputKind]: { kind: K; request: TStampedWorldInputRequest<K> };
}[TStampedWorldInputKind];
import type { JoinGameRequest } from "@lorahworld/common/JoinGameRequest";
import type { Character } from "@lorahworld/common/player";
import type { ICharacterStore } from "@/characters/ICharacterStore";
import type { IAdminStore } from "@/admin/IAdminStore";
import type {
  ISetWorldTimeOpts,
  IWorldTimeController,
} from "@/admin/WorldTimeController";
import type {
  ISetWorldWeatherOpts,
  ISetWorldWeatherResult,
  IWorldWeatherController,
} from "@/admin/WorldWeatherController";
import type {
  ISetWorldMobSpawningCommandOpts,
  ISetWorldMobSpawningResult,
  IWorldMobSpawningController,
} from "@/admin/WorldMobSpawningController";
import type {
  ICreateWorldOpts,
  IWorldCreationController,
} from "@/admin/WorldCreationController";
import type {
  IDeleteWorldOpts,
  IWorldDeletionController,
  IWorldDeletionResult,
} from "@/admin/WorldDeletionController";
import type {
  ISwapConnectedPlayerOpts,
  IWorldSwapController,
  TPortalPlacementVerdict,
} from "@/world/WorldSwapController";
import type {
  IAdminPlayerCommandController,
  IGiveItemOpts,
  IGrantLoadoutOpts,
  ISetGodModeOpts,
  ISetGameModeOpts,
  IOpenDungeonPortalOpts,
  IPlacePrefabOpts,
  IEditTerrainOpts,
  IGrantSkillExperienceOpts,
  IHealPlayerOpts,
} from "@/admin/AdminPlayerCommandController";
import { CharacterNameTakenError } from "@/characters/CharacterNameTakenError";
import type { WorldDefinition } from "@lorahworld/common/WorldDefinition";
import type {
  CreateWorldRequest,
  CreateWorldResponse,
  DeleteWorldResponse,
  GiveItemResponse,
  GrantLoadoutResponse,
  SetGodModeResponse,
  SetGameModeResponse,
  OpenDungeonPortalResponse,
  PlacePrefabResponse,
  EditTerrainResponse,
  GrantSkillExperienceResponse,
  HealPlayerResponse,
  PlaceBlockRequest,
  SuicideRequest,
  PlayEmoteRequest,
  SetItemAbilityRequest,
  ChestTransferRequest,
  TalkToNpcRequest,
  ChooseDialogOptionRequest,
  QueryWorldsResponse,
  SetTimeResponse,
  SetWeatherResponse,
  SetMobSpawningResponse,
  SwapWorldResponse,
  SendServerAnnouncementResponse,
  SendPrivateMessageResponse,
} from "@lorahworld/common/SocketEvents";
import {
  DefaultChunkRenderDistance,
  DefaultClientMaxRenderDistance,
  DefaultChunkSize,
  IN_GAME_DAY_TICKS,
  type LorahworldServerConfig,
} from "@lorahworld/common/LorahworldServerConfig";
import { DEFAULT_TERRAIN_GENERATOR_ID } from "@lorahworld/common/ChunkTerrainGenerator";
import {
  createAnnounceChatMessageEventSchema,
  createAnnounceServerMessageEventSchema,
  createAnnounceServerConfigEventSchema,
  createAnnounceServerPlayerListEventSchema,
  createAnnouncePrivateMessageEventSchema,
  createQueryWorldsResponseSchema,
  createQueryServerPerformanceResponseSchema,
  type QueryServerPerformanceResponse,
} from "@lorahworld/common/SocketEvents";
import type { ServerPerfReport } from "@lorahworld/common/Perf";
import { z } from "zod";
import { DefaultCharacterAppearance } from "@lorahworld/common/player";
import type { GameModeId } from "@lorahworld/common/GameModes";

const flush = (): Promise<void> => new Promise((resolve) => setTimeout(resolve, 0));

const AUTHED_UID = "22222222-2222-2222-2222-222222222222";
const OTHER_UID = "33333333-3333-3333-3333-333333333333";
const CHARACTER_ID = "44444444-4444-4444-4444-444444444444";

const TEST_SERVER_CONFIG: LorahworldServerConfig = {
  environment: "test",
  api_server_id: "lorahworld-server",
  tickrate: 40,
  ticks_per_game_day: IN_GAME_DAY_TICKS,
  debug: false,
  game_server_port: 4269,
  server_name: "lorahworld-server",
  max_players: 8,
  respawn_time: 50,
  max_health: 100,
  max_mana: 100,
  chunk_size: DefaultChunkSize,
  chunk_render_distance: DefaultChunkRenderDistance,
  client_max_render_distance: DefaultClientMaxRenderDistance,
  default_world_id: "lorahworld",
  default_terrain_generator: DEFAULT_TERRAIN_GENERATOR_ID,
  default_mob_spawning: "standard",
  default_mob_despawning: "distant",
  default_ground_friction: 6,
  default_air_friction: 1.2,
  default_atmosphere: "overworld",
  default_dungeon_portals: "enabled",
  default_building: "enabled",
  default_pvp: "enabled",
  default_inventory_on_death: "keep_all",
};

const joinRequest = (uid: string): JoinGameRequest => ({
  type: "join",
  uid,
  character_id: CHARACTER_ID,
});

function storedWorld(id: string, time_epoch_ms: number): WorldDefinition {
  return {
    type: "world-definition",
    id,
    name: id,
    terrain_generator: DEFAULT_TERRAIN_GENERATOR_ID,
    time_epoch_ms,
    time_override: null,
    mob_spawning: "standard",
    mob_despawning: "distant",
    ground_friction: 6,
    air_friction: 1.2,
    atmosphere: "overworld",
    dungeon_portals: "enabled",
    building: "enabled",
    pvp: "enabled",
    inventory_on_death: "keep_all",
  };
}

function characterFor(owner_uid: string, name: string = "player_one"): Character {
  return {
    character_id: CHARACTER_ID,
    owner_uid,
    name,
    appearance: DefaultCharacterAppearance,
  };
}

/** In-memory ICharacterStore fake seeded with a fixed character list. */
function fakeCharacterStore(seed: readonly Character[] = []): ICharacterStore & {
  characters: Character[];
} {
  const characters: Character[] = [...seed];
  return {
    characters,
    listForUser: (owner_uid: string): Promise<readonly Character[]> =>
      Promise.resolve(characters.filter((c) => c.owner_uid === owner_uid)),
    get: (character_id: string): Promise<Character | null> =>
      Promise.resolve(
        characters.find((c) => c.character_id === character_id) ?? null,
      ),
    create: (input): Promise<Character> => {
      if (characters.some((c) => c.name === input.name)) {
        return Promise.reject(new CharacterNameTakenError(input.name));
      }
      const character: Character = {
        character_id: crypto.randomUUID(),
        owner_uid: input.owner_uid,
        name: input.name,
        appearance: input.appearance,
      };
      characters.push(character);
      return Promise.resolve(character);
    },
    updateAppearance: (input): Promise<Character | null> => {
      const character = characters.find(
        (c) =>
          c.character_id === input.character_id &&
          c.owner_uid === input.owner_uid,
      );
      if (!character) {
        return Promise.resolve(null);
      }
      character.appearance = input.appearance;
      return Promise.resolve(character);
    },
    delete: (input): Promise<Character | null> => {
      const index = characters.findIndex(
        (c) =>
          c.character_id === input.character_id &&
          c.owner_uid === input.owner_uid,
      );
      if (index === -1) {
        return Promise.resolve(null);
      }
      const [deleted] = characters.splice(index, 1);
      return Promise.resolve(deleted ?? null);
    },
    // Every character here has been through the tutorial already
    getTutorialStatus: (character_id: string) =>
      Promise.resolve(characters.some((c) => c.character_id === character_id) ? "completed" : null),
    finishTutorial: (): Promise<boolean> => Promise.resolve(false),
  };
}

interface FakeSocket {
  id: string;
  data: { uid?: string };
  handlers: Map<string, (...args: any[]) => void>;
  emitted: { event: string; payload: unknown }[];
  on(event: string, handler: (...args: any[]) => void): void;
  emit(event: string, payload: unknown): void;
}

function fakeSocket(
  authedUid: string | undefined,
  id: string = "socket-1",
): FakeSocket {
  return {
    id,
    data: { uid: authedUid },
    handlers: new Map(),
    emitted: [],
    on(event, handler) {
      this.handlers.set(event, handler);
    },
    emit(event, payload) {
      this.emitted.push({ event, payload });
    },
  };
}

/** Wire up handlers and return the per-socket event triggers + a join spy. */
/** What the fake perf reporter answers queryServerPerformance with. */
const FAKE_PERF_REPORT: ServerPerfReport = {
  generated_at_ms: 1_000,
  main: null,
  worlds: [],
};

function setup(
  authedUid: string | undefined,
  store: ICharacterStore = fakeCharacterStore([characterFor(AUTHED_UID)]),
  adminUids: readonly string[] = [],
): {
  socket: FakeSocket;
  joinCalls: JoinGameRequest[];
  /** Seed this to make the fake WorldManager report a joined character. */
  joinedCharacters: Map<string, IJoinedCharacterReference>;
  /** Seed this (socket id => world id) to say which world a joined socket is in. */
  joinedWorlds: Map<string, string>;
  /** Seed this (uid => game mode) for players outside survival. */
  gameModes: Map<string, GameModeId>;
  /** playEmote requests forwarded into the fake WorldManager, with the socket. */
  emoteCalls: { socket_id: string; request: PlayEmoteRequest }[];
  /** How often the player list broadcaster was asked to send the list again. */
  playerListSchedules: { count: number };
  /** Events broadcast to every connected socket via server.emit. */
  broadcasts: { event: string; payload: unknown }[];
  /** setTime commands that made it past the admin check. */
  setTimeCalls: ISetWorldTimeOpts[];
  /** World ids the fake world time controller reports as existing. */
  existingWorlds: Set<string>;
  /** setWeather commands that made it past the admin check. */
  setWeatherCalls: ISetWorldWeatherOpts[];
  /** setMobSpawning commands that made it past the admin check. */
  setMobSpawningCalls: ISetWorldMobSpawningCommandOpts[];
  /** setInventoryOnDeath commands that made it past the admin check. */
  setInventoryOnDeathCalls: ISetWorldInventoryOnDeathCommandOpts[];
  /** setBuilding commands that made it past the admin check. */
  setBuildingCalls: ISetWorldBuildingCommandOpts[];
  /** setPvp commands that made it past the admin check. */
  setPvpCalls: ISetWorldPvpCommandOpts[];
  setDungeonPortalsCalls: ISetWorldDungeonPortalsCommandOpts[];
  /** createWorld commands that made it past the admin check. */
  createWorldCalls: ICreateWorldOpts[];
  /** How the fake world creation controller behaves (mutate to seed). */
  worldCreation: { failure: Error | null };
  /** deleteWorld commands that made it past the admin check. */
  deleteWorldCalls: IDeleteWorldOpts[];
  /** How the fake world deletion controller behaves (mutate to seed). */
  worldDeletion: { kicked_players: number; failure: Error | null };
  /** swapWorld commands that made it past the admin check. */
  swapWorldCalls: ISwapConnectedPlayerOpts[];
  /** healPlayer commands that made it past the admin check. */
  healPlayerCalls: IHealPlayerOpts[];
  /** giveItem commands that made it past the admin check. */
  giveItemCalls: IGiveItemOpts[];
  /** grantSkillExperience commands that made it past the admin check. */
  grantSkillExperienceCalls: IGrantSkillExperienceOpts[];
  /** grantLoadout commands that made it past the admin check. */
  grantLoadoutCalls: IGrantLoadoutOpts[];
  setGodModeCalls: ISetGodModeOpts[];
  /** setGameMode commands that made it past the admin check. */
  setGameModeCalls: ISetGameModeOpts[];
  openDungeonPortalCalls: IOpenDungeonPortalOpts[];
  /** The map editor's prefab and terrain brush commands that made it past the admin check. */
  placePrefabCalls: IPlacePrefabOpts[];
  editTerrainCalls: IEditTerrainOpts[];
  /** Portal placement checks the placeBlock handler ran. */
  portalPlacementChecks: { socket_id: string; destination: string }[];
  /** How the fake portal placement gate answers (mutate to seed). */
  portalPlacement: { verdict: TPortalPlacementVerdict };
  /** placeBlock requests forwarded into the fake WorldManager. */
  placeBlockCalls: PlaceBlockRequest[];
  /** suicide requests forwarded into the fake WorldManager, with the socket. */
  suicideCalls: { socket_id: string; request: SuicideRequest }[];
  /** setItemAbility requests forwarded into the fake WorldManager, with the socket. */
  setItemAbilityCalls: { socket_id: string; request: SetItemAbilityRequest }[];
  /** chestTransfer requests forwarded into the fake WorldManager, with the socket. */
  chestTransferCalls: { socket_id: string; request: ChestTransferRequest }[];
  /** talkToNpc / chooseDialogOption requests forwarded into the fake WorldManager. */
  npcCalls: { socket_id: string; request: TalkToNpcRequest | ChooseDialogOptionRequest }[];
  /** Worlds the fake listWorlds resolves with (mutate to seed). */
  storedWorlds: WorldDefinition[];
  /** Live handles the fake WorldManager reports, keyed by world id. */
  loadedWorlds: Map<string, { isActive: boolean; playerCount: number }>;
  /** How the fake listWorlds behaved: bump on call, set failure to reject. */
  worldsListing: { calls: number; failure: Error | null };
  trigger: (event: string, ...args: unknown[]) => void;
  /** Connect an additional fake socket to the server's main namespace. */
  connectSocket: (authedUid: string | undefined, id: string) => FakeSocket;
} {
  const joinCalls: JoinGameRequest[] = [];
  const joinedCharacters = new Map<string, IJoinedCharacterReference>();
  const joinedWorlds = new Map<string, string>();
  const gameModes = new Map<string, GameModeId>();
  const emoteCalls: { socket_id: string; request: PlayEmoteRequest }[] = [];
  const playerListSchedules: { count: number } = { count: 0 };
  const broadcasts: { event: string; payload: unknown }[] = [];
  const loadedWorlds = new Map<
    string,
    { isActive: boolean; playerCount: number }
  >();
  const placeBlockCalls: PlaceBlockRequest[] = [];
  const suicideCalls: { socket_id: string; request: SuicideRequest }[] = [];
  const setItemAbilityCalls: { socket_id: string; request: SetItemAbilityRequest }[] = [];
  const chestTransferCalls: { socket_id: string; request: ChestTransferRequest }[] = [];
  const npcCalls: { socket_id: string; request: TalkToNpcRequest | ChooseDialogOptionRequest }[] = [];
  const worlds = {
    join: (_socket: unknown, req: JoinGameRequest): Promise<void> => {
      joinCalls.push(req);
      return Promise.resolve();
    },
    getSocketCharacter: (socketId: string): IJoinedCharacterReference | null =>
      joinedCharacters.get(socketId) ?? null,
    getSocketWorldId: (socketId: string): string | null =>
      joinedWorlds.get(socketId) ?? null,
    getPlayerGameMode: (uid: string): GameModeId => gameModes.get(uid) ?? "survival",
    // Like the real one: a playing player, by uid or character name (any case)
    findConnectedPlayer: (target: string) => {
      const wanted: string = target.trim().toLowerCase();
      for (const [socket_id, character] of joinedCharacters) {
        const uid: string | undefined = namespaceSockets.get(socket_id)?.data.uid;
        if (uid && (uid === target || character.character_name.toLowerCase() === wanted)) {
          return {
            uid,
            world_id: joinedWorlds.get(socket_id) ?? "lorahworld",
            character_name: character.character_name,
          };
        }
      }
      return null;
    },
    leave: (): void => {},
    getWorld: (worldId: string) => loadedWorlds.get(worldId),
    forwardInput: <K extends TStampedWorldInputKind>(
      socket_id: string,
      kind: K,
      request: TStampedWorldInputRequest<K>,
    ): void => {
      const forwarded = { kind, request } as TForwardedInput;
      switch (forwarded.kind) {
        case "playEmote":
          emoteCalls.push({ socket_id, request: forwarded.request });
          return;
        case "placeBlock":
          placeBlockCalls.push(forwarded.request);
          return;
        case "suicide":
          suicideCalls.push({ socket_id, request: forwarded.request });
          return;
        case "setItemAbility":
          setItemAbilityCalls.push({ socket_id, request: forwarded.request });
          return;
        case "chestTransfer":
          chestTransferCalls.push({ socket_id, request: forwarded.request });
          return;
        case "talkToNpc":
        case "chooseDialogOption":
          npcCalls.push({ socket_id, request: forwarded.request });
          return;
      }
    },
  } as unknown as WorldManager;

  const namespaceSockets = new Map<string, FakeSocket>();
  let connectionHandler: ((socket: unknown) => void) | undefined;
  const server = {
    on: (event: string, handler: (socket: unknown) => void): void => {
      if (event === "connection") {
        connectionHandler = handler;
      }
    },
    of: (_namespace: string): { sockets: Map<string, FakeSocket> } => ({
      sockets: namespaceSockets,
    }),
    emit: (event: string, payload: unknown): void => {
      broadcasts.push({ event, payload });
    },
  } as unknown as IGameServer;

  const admins: IAdminStore = {
    isAdmin: (uid: string): Promise<boolean> =>
      Promise.resolve(adminUids.includes(uid)),
    list: (): Promise<readonly string[]> => Promise.resolve(adminUids),
  };

  const setTimeCalls: ISetWorldTimeOpts[] = [];
  const existingWorlds = new Set<string>(["lorahworld", "other_world"]);
  const worldTime: IWorldTimeController = {
    setWorldTime: (opts: ISetWorldTimeOpts): Promise<readonly WorldDefinition[]> => {
      setTimeCalls.push(opts);
      const targets: readonly string[] = opts.world
        ? existingWorlds.has(opts.world)
          ? [opts.world]
          : []
        : [...existingWorlds];
      return Promise.resolve(
        targets.map((id: string): WorldDefinition => ({
          type: "world-definition",
          id,
          name: id,
          terrain_generator: DEFAULT_TERRAIN_GENERATOR_ID,
          time_epoch_ms: 0,
          time_override: {
            phase: opts.daylight_cycle,
            applied_at_ms: 1,
            applied_by_uid: opts.admin_uid,
          },
          mob_spawning: "standard",
          mob_despawning: "distant",
          ground_friction: 6,
          air_friction: 1.2,
          atmosphere: "overworld",
          dungeon_portals: "enabled",
          building: "enabled",
          pvp: "enabled",
          inventory_on_death: "keep_all",
        })),
      );
    },
  };

  // Fake dungeon portals controller: like the inventory-on-death one below.
  const setDungeonPortalsCalls: ISetWorldDungeonPortalsCommandOpts[] = [];
  const worldDungeonPortals: IWorldDungeonPortalsController = {
    setWorldDungeonPortals: (
      opts: ISetWorldDungeonPortalsCommandOpts,
    ): Promise<ISetWorldDungeonPortalsResult> => {
      setDungeonPortalsCalls.push(opts);
      const targets: readonly string[] = opts.world
        ? existingWorlds.has(opts.world)
          ? [opts.world]
          : []
        : [...existingWorlds];
      return Promise.resolve({
        updated: targets.map((id: string): WorldDefinition => ({
          type: "world-definition",
          id,
          name: id,
          terrain_generator: DEFAULT_TERRAIN_GENERATOR_ID,
          time_epoch_ms: 0,
          time_override: null,
          mob_spawning: "standard",
          mob_despawning: "distant",
          inventory_on_death: "keep_all",
          ground_friction: 6,
          air_friction: 1.2,
          atmosphere: "overworld",
          dungeon_portals: opts.dungeon_portals,
          building: "enabled",
          pvp: "enabled",
        })),
        live: targets.filter((id: string): boolean => id === "lorahworld"),
      });
    },
  };

  // Fake inventory-on-death controller: like the mob spawning one below.
  const setInventoryOnDeathCalls: ISetWorldInventoryOnDeathCommandOpts[] = [];
  const worldInventoryOnDeath: IWorldInventoryOnDeathController = {
    setWorldInventoryOnDeath: (
      opts: ISetWorldInventoryOnDeathCommandOpts,
    ): Promise<ISetWorldInventoryOnDeathResult> => {
      setInventoryOnDeathCalls.push(opts);
      const targets: readonly string[] = opts.world
        ? existingWorlds.has(opts.world)
          ? [opts.world]
          : []
        : [...existingWorlds];
      return Promise.resolve({
        updated: targets.map((id: string): WorldDefinition => ({
          type: "world-definition",
          id,
          name: id,
          terrain_generator: DEFAULT_TERRAIN_GENERATOR_ID,
          time_epoch_ms: 0,
          time_override: null,
          mob_spawning: "standard",
          mob_despawning: "distant",
          inventory_on_death: opts.inventory_on_death,
          ground_friction: 6,
          air_friction: 1.2,
          atmosphere: "overworld",
          dungeon_portals: "enabled",
          building: "enabled",
          pvp: "enabled",
        })),
        live: targets.filter((id: string): boolean => id === "lorahworld"),
      });
    },
  };
  // Fake building controller: like the inventory-on-death one above.
  const setBuildingCalls: ISetWorldBuildingCommandOpts[] = [];
  const worldBuilding: IWorldBuildingController = {
    setWorldBuilding: (opts: ISetWorldBuildingCommandOpts): Promise<ISetWorldBuildingResult> => {
      setBuildingCalls.push(opts);
      const targets: readonly string[] = opts.world
        ? existingWorlds.has(opts.world)
          ? [opts.world]
          : []
        : [...existingWorlds];
      return Promise.resolve({
        updated: targets.map((id: string): WorldDefinition => ({
          type: "world-definition",
          id,
          name: id,
          terrain_generator: DEFAULT_TERRAIN_GENERATOR_ID,
          time_epoch_ms: 0,
          time_override: null,
          mob_spawning: "standard",
          mob_despawning: "distant",
          inventory_on_death: "keep_all",
          ground_friction: 6,
          air_friction: 1.2,
          atmosphere: "overworld",
          dungeon_portals: "enabled",
          building: opts.building,
          pvp: "enabled",
        })),
        live: targets.filter((id: string): boolean => id === "lorahworld"),
      });
    },
  };
  // Fake PvP controller: like the inventory-on-death one above.
  const setPvpCalls: ISetWorldPvpCommandOpts[] = [];
  const worldPvp: IWorldPvpController = {
    setWorldPvp: (opts: ISetWorldPvpCommandOpts): Promise<ISetWorldPvpResult> => {
      setPvpCalls.push(opts);
      const targets: readonly string[] = opts.world
        ? existingWorlds.has(opts.world)
          ? [opts.world]
          : []
        : [...existingWorlds];
      return Promise.resolve({
        updated: targets.map((id: string): WorldDefinition => ({
          type: "world-definition",
          id,
          name: id,
          terrain_generator: DEFAULT_TERRAIN_GENERATOR_ID,
          time_epoch_ms: 0,
          time_override: null,
          mob_spawning: "standard",
          mob_despawning: "distant",
          inventory_on_death: "keep_all",
          ground_friction: 6,
          air_friction: 1.2,
          atmosphere: "overworld",
          dungeon_portals: "enabled",
          building: "enabled",
          pvp: opts.pvp,
        })),
        live: targets.filter((id: string): boolean => id === "lorahworld"),
      });
    },
  };
  // Fake mob spawning controller: the worlds in `existingWorlds` exist (and
  // are updated), only 'lorahworld' has a running worker.
  const setMobSpawningCalls: ISetWorldMobSpawningCommandOpts[] = [];
  const worldMobSpawning: IWorldMobSpawningController = {
    setWorldMobSpawning: (
      opts: ISetWorldMobSpawningCommandOpts,
    ): Promise<ISetWorldMobSpawningResult> => {
      setMobSpawningCalls.push(opts);
      const targets: readonly string[] = opts.world
        ? existingWorlds.has(opts.world)
          ? [opts.world]
          : []
        : [...existingWorlds];
      const updated: WorldDefinition[] = targets.map(
        (id: string): WorldDefinition => ({
          type: "world-definition",
          id,
          name: id,
          terrain_generator: DEFAULT_TERRAIN_GENERATOR_ID,
          time_epoch_ms: 0,
          time_override: null,
          mob_spawning: opts.mob_spawning,
          mob_despawning: "distant",
          ground_friction: 6,
          air_friction: 1.2,
          atmosphere: "overworld",
          dungeon_portals: "enabled",
          building: "enabled",
          pvp: "enabled",
          inventory_on_death: "keep_all",
        }),
      );
      return Promise.resolve({
        updated,
        live: targets.filter((id) => id === "lorahworld"),
      });
    },
  };

  // Fake weather controller: 'lorahworld' is a loaded overworld, 'dungeon' a
  // loaded cavern (clear only), anything else is not loaded.
  const setWeatherCalls: ISetWorldWeatherOpts[] = [];
  const worldWeather: IWorldWeatherController = {
    setWorldWeather: (opts: ISetWorldWeatherOpts): ISetWorldWeatherResult => {
      setWeatherCalls.push(opts);
      const targets: readonly string[] = opts.world
        ? [opts.world]
        : ["lorahworld", "dungeon"];
      const applied: string[] = [];
      const unsupported: string[] = [];
      const not_loaded: string[] = [];
      for (const world of targets) {
        if (world === "lorahworld") {
          applied.push(world);
        } else if (world === "dungeon") {
          (opts.weather === "clear" ? applied : unsupported).push(world);
        } else {
          not_loaded.push(world);
        }
      }
      return { applied, unsupported, not_loaded };
    },
  };

  // Fake world creation controller: creates any world the fake world time
  // controller does not already know about.
  const createWorldCalls: ICreateWorldOpts[] = [];
  const worldCreation: { failure: Error | null } = { failure: null };
  const worldCreationController: IWorldCreationController = {
    createWorld: (opts: ICreateWorldOpts): Promise<CreateWorldResponse> => {
      createWorldCalls.push(opts);
      if (worldCreation.failure) {
        return Promise.reject(worldCreation.failure);
      }
      if (existingWorlds.has(opts.request.id)) {
        return Promise.resolve({
          ok: false,
          reason: `A world with id '${opts.request.id}' already exists.`,
        });
      }
      return Promise.resolve({
        ok: true,
        world: {
          type: "world-definition",
          ...opts.request,
          time_epoch_ms: 3_000,
          time_override: null,
        },
      });
    },
  };

  const deleteWorldCalls: IDeleteWorldOpts[] = [];
  const worldDeletion: { kicked_players: number; failure: Error | null } = {
    kicked_players: 0,
    failure: null,
  };
  const worldDeletionController: IWorldDeletionController = {
    deleteWorld: (opts: IDeleteWorldOpts): Promise<IWorldDeletionResult | null> => {
      deleteWorldCalls.push(opts);
      if (worldDeletion.failure) {
        return Promise.reject(worldDeletion.failure);
      }
      if (!existingWorlds.has(opts.world)) {
        return Promise.resolve(null);
      }
      const deleted: WorldDefinition = storedWorld(opts.world, 1_000);
      const isDefault: boolean =
        opts.world === TEST_SERVER_CONFIG.default_world_id;
      return Promise.resolve({
        deleted,
        kicked_players: worldDeletion.kicked_players,
        regenerated: isDefault ? storedWorld(opts.world, 2_000) : null,
      });
    },
  };

  // Fake world swap controller: swaps succeed for worlds the fake world time
  // controller also knows about (or with create set); portal placement is
  // seeded through `portalPlacement`.
  const swapWorldCalls: ISwapConnectedPlayerOpts[] = [];
  const portalPlacementChecks: { socket_id: string; destination: string }[] = [];
  const portalPlacement: { verdict: TPortalPlacementVerdict } = {
    verdict: { ok: true },
  };
  const worldSwapController: IWorldSwapController = {
    swapConnectedPlayer: (
      opts: ISwapConnectedPlayerOpts,
    ): Promise<SwapWorldResponse> => {
      swapWorldCalls.push(opts);
      if (!existingWorlds.has(opts.world) && !opts.create) {
        return Promise.resolve({
          ok: false,
          reason: `Unknown world '${opts.world}'. Add 'create' to create it.`,
        });
      }
      return Promise.resolve({
        ok: true,
        world: opts.world,
        created: !existingWorlds.has(opts.world),
      });
    },
    canPlacePortal: (opts: {
      socket_id: string;
      destination: string;
    }): Promise<TPortalPlacementVerdict> => {
      portalPlacementChecks.push(opts);
      return Promise.resolve(portalPlacement.verdict);
    },
    onPortalContact: (): void => {},
  };

  // Fake admin player command controller: heals to full, gives everything
  // asked for and grants all the experience, echoing the target back as its
  // own name.
  const healPlayerCalls: IHealPlayerOpts[] = [];
  const giveItemCalls: IGiveItemOpts[] = [];
  const grantSkillExperienceCalls: IGrantSkillExperienceOpts[] = [];
  const grantLoadoutCalls: IGrantLoadoutOpts[] = [];
  const setGodModeCalls: ISetGodModeOpts[] = [];
  const setGameModeCalls: ISetGameModeOpts[] = [];
  const openDungeonPortalCalls: IOpenDungeonPortalOpts[] = [];
  const placePrefabCalls: IPlacePrefabOpts[] = [];
  const editTerrainCalls: IEditTerrainOpts[] = [];
  const adminPlayerCommands: IAdminPlayerCommandController = {
    placePrefab: (opts: IPlacePrefabOpts): Promise<PlacePrefabResponse> => {
      placePrefabCalls.push(opts);
      return Promise.resolve({
        ok: true,
        prefab_id: opts.prefab_id,
        placed: 1,
        cleared: 0,
        bounds: { min: opts.anchor, max: opts.anchor },
      });
    },
    editTerrain: (opts: IEditTerrainOpts): Promise<EditTerrainResponse> => {
      editTerrainCalls.push(opts);
      return Promise.resolve({ ok: true, tool: opts.tool, vertices: 1, tiles: 1, ground_cover: 0 });
    },
    healPlayer: (opts: IHealPlayerOpts): Promise<HealPlayerResponse> => {
      healPlayerCalls.push(opts);
      return Promise.resolve({
        ok: true,
        target: {
          uid: opts.admin_uid,
          character_name: opts.target ?? "player_one",
          world: "lorahworld",
        },
        health: TEST_SERVER_CONFIG.max_health,
        max_health: TEST_SERVER_CONFIG.max_health,
      });
    },
    giveItem: (opts: IGiveItemOpts): Promise<GiveItemResponse> => {
      giveItemCalls.push(opts);
      return Promise.resolve({
        ok: true,
        target: {
          uid: opts.admin_uid,
          character_name: opts.target ?? "player_one",
          world: "lorahworld",
        },
        item_type_id: opts.item_type_id,
        given: opts.quantity,
        remaining: 0,
      });
    },
    grantSkillExperience: (
      opts: IGrantSkillExperienceOpts,
    ): Promise<GrantSkillExperienceResponse> => {
      grantSkillExperienceCalls.push(opts);
      return Promise.resolve({
        ok: true,
        target: {
          uid: opts.admin_uid,
          character_name: opts.target ?? "player_one",
          world: "lorahworld",
        },
        tree_id: opts.tree_id,
        experience: opts.amount,
        level: 0,
      });
    },
    openDungeonPortal: (opts: IOpenDungeonPortalOpts): Promise<OpenDungeonPortalResponse> => {
      openDungeonPortalCalls.push(opts);
      return Promise.resolve({
        ok: true,
        target: {
          uid: opts.admin_uid,
          character_name: opts.target ?? "player_one",
          world: "lorahworld",
        },
        dungeon_type_id: opts.dungeon_type_id ?? "catacombs",
        dungeon_world_id: "dungeon-abcdefghijkl",
        position: [4, 0, 9],
      });
    },
    setGodMode: (opts: ISetGodModeOpts): Promise<SetGodModeResponse> => {
      setGodModeCalls.push(opts);
      return Promise.resolve({
        ok: true,
        target: {
          uid: opts.admin_uid,
          character_name: opts.target ?? "player_one",
          world: "lorahworld",
        },
        enabled: opts.enabled ?? true,
      });
    },
    setGameMode: (opts: ISetGameModeOpts): Promise<SetGameModeResponse> => {
      setGameModeCalls.push(opts);
      return Promise.resolve({
        ok: true,
        target: {
          uid: opts.admin_uid,
          character_name: opts.target ?? "player_one",
          world: "lorahworld",
        },
        game_mode: opts.game_mode,
        previous: "survival",
      });
    },
    grantLoadout: (opts: IGrantLoadoutOpts): Promise<GrantLoadoutResponse> => {
      grantLoadoutCalls.push(opts);
      return Promise.resolve({
        ok: true,
        target: {
          uid: opts.admin_uid,
          character_name: opts.target ?? "player_one",
          world: "lorahworld",
        },
        skill_trees: ["archery"],
        weapons: [
          { item_type_id: "fire_staff", inventory_slot: 0, abilities: [] },
        ],
        not_given: [],
      });
    },
  };

  const storedWorlds: WorldDefinition[] = [
    storedWorld("lorahworld", 1_000),
    storedWorld("other_world", 2_000),
  ];
  const worldsListing: { calls: number; failure: Error | null } = {
    calls: 0,
    failure: null,
  };
  const listWorlds = (): Promise<readonly WorldDefinition[]> => {
    worldsListing.calls += 1;
    return worldsListing.failure
      ? Promise.reject(worldsListing.failure)
      : Promise.resolve(storedWorlds);
  };

  setupConnectionHandlers({
    server,
    worlds,
    characters: store,
    admins,
    worldTime,
    worldWeather,
    worldMobSpawning,
    worldInventoryOnDeath,
    worldBuilding,
    worldPvp,
    worldDungeonPortals,
    worldCreation: worldCreationController,
    worldDeletion: worldDeletionController,
    worldSwap: worldSwapController,
    adminPlayerCommands,
    listWorlds,
    perf: { report: (): ServerPerfReport => FAKE_PERF_REPORT },
    playerList: {
      schedule: (): void => {
        playerListSchedules.count += 1;
      },
      dispose: (): void => {},
    },
    config: TEST_SERVER_CONFIG,
  });
  if (!connectionHandler) {
    throw new Error("connection handler was not registered");
  }

  const connectSocket = (uid: string | undefined, id: string): FakeSocket => {
    const connected = fakeSocket(uid, id);
    namespaceSockets.set(connected.id, connected);
    connectionHandler!(connected);
    return connected;
  };

  const socket = connectSocket(authedUid, "socket-1");

  return {
    socket,
    joinCalls,
    joinedCharacters,
    joinedWorlds,
    gameModes,
    emoteCalls,
    playerListSchedules,
    broadcasts,
    setTimeCalls,
    existingWorlds,
    setWeatherCalls,
    setMobSpawningCalls,
    setInventoryOnDeathCalls,
    setBuildingCalls,
    setPvpCalls,
    setDungeonPortalsCalls,
    createWorldCalls,
    worldCreation,
    deleteWorldCalls,
    worldDeletion,
    swapWorldCalls,
    healPlayerCalls,
    giveItemCalls,
    grantSkillExperienceCalls,
    grantLoadoutCalls,
    setGodModeCalls,
    setGameModeCalls,
    openDungeonPortalCalls,
    placePrefabCalls,
    editTerrainCalls,
    portalPlacementChecks,
    portalPlacement,
    placeBlockCalls,
    suicideCalls,
    setItemAbilityCalls,
    chestTransferCalls,
    npcCalls,
    storedWorlds,
    loadedWorlds,
    worldsListing,
    trigger: (event, ...args) => {
      const handler = socket.handlers.get(event);
      if (!handler) {
        throw new Error(`'${event}' handler was not registered`);
      }
      handler(...args);
    },
    connectSocket,
  };
}

describe("setupConnectionHandlers playerJoin uid enforcement", () => {
  test("joins when the requested uid matches the authenticated uid", async () => {
    const { socket, joinCalls, trigger } = setup(AUTHED_UID);
    trigger("playerJoin", joinRequest(AUTHED_UID));
    await flush();
    expect(joinCalls).toHaveLength(1);
    expect(joinCalls[0]!.uid).toBe(AUTHED_UID);
    expect(joinCalls[0]!.character_id).toBe(CHARACTER_ID);
    expect(socket.emitted.find((e) => e.event === "joinRejected")).toBeUndefined();
  });

  test("rejects when the requested uid does not match the authenticated uid", async () => {
    const { socket, joinCalls, trigger } = setup(AUTHED_UID);
    trigger("playerJoin", joinRequest(OTHER_UID));
    await flush();
    expect(joinCalls).toHaveLength(0);
    const rejection = socket.emitted.find((e) => e.event === "joinRejected");
    expect(rejection).toBeDefined();
  });

  test("rejects when the socket has no authenticated uid", async () => {
    const { joinCalls, socket, trigger } = setup(undefined);
    trigger("playerJoin", joinRequest(AUTHED_UID));
    await flush();
    expect(joinCalls).toHaveLength(0);
    expect(socket.emitted.find((e) => e.event === "joinRejected")).toBeDefined();
  });
});

describe("setupConnectionHandlers character management", () => {
  test("queryMyCharacters responds with the authenticated user's characters", async () => {
    const { socket, trigger } = setup(AUTHED_UID);
    trigger("queryMyCharacters");
    await flush();
    const response = socket.emitted.find((e) => e.event === "myCharacters");
    expect(response).toBeDefined();
    const payload = response!.payload as { characters: readonly Character[] };
    expect(payload.characters).toHaveLength(1);
    expect(payload.characters[0]!.owner_uid).toBe(AUTHED_UID);
  });

  test("createCharacter creates and acknowledges a new character", async () => {
    const store = fakeCharacterStore();
    const { socket, trigger } = setup(AUTHED_UID, store);
    trigger("createCharacter", { type: "createCharacter", name: "my_hero" });
    await flush();
    const response = socket.emitted.find((e) => e.event === "characterCreated");
    expect(response).toBeDefined();
    const payload = response!.payload as { character: Character };
    expect(payload.character.name).toBe("my_hero");
    expect(payload.character.owner_uid).toBe(AUTHED_UID);
    expect(store.characters).toHaveLength(1);
  });

  test("createCharacter rejects a duplicate character name", async () => {
    const store = fakeCharacterStore([characterFor(OTHER_UID, "taken_name")]);
    const { socket, trigger } = setup(AUTHED_UID, store);
    trigger("createCharacter", { type: "createCharacter", name: "taken_name" });
    await flush();
    const rejection = socket.emitted.find(
      (e) => e.event === "characterActionRejected",
    );
    expect(rejection).toBeDefined();
    expect(socket.emitted.find((e) => e.event === "characterCreated")).toBeUndefined();
  });

  test("updateCharacterAppearance updates a character owned by the user", async () => {
    const store = fakeCharacterStore([characterFor(AUTHED_UID)]);
    const { socket, trigger } = setup(AUTHED_UID, store);
    trigger("updateCharacterAppearance", {
      type: "updateCharacterAppearance",
      character_id: CHARACTER_ID,
      appearance: { shirtColor: "#00ff00" },
    });
    await flush();
    const response = socket.emitted.find((e) => e.event === "characterUpdated");
    expect(response).toBeDefined();
    const payload = response!.payload as { character: Character };
    expect(payload.character.appearance.shirtColor).toBe("#00ff00");
  });

  test("updateCharacterAppearance rejects a character owned by someone else", async () => {
    const store = fakeCharacterStore([characterFor(OTHER_UID)]);
    const { socket, trigger } = setup(AUTHED_UID, store);
    trigger("updateCharacterAppearance", {
      type: "updateCharacterAppearance",
      character_id: CHARACTER_ID,
      appearance: { shirtColor: "#00ff00" },
    });
    await flush();
    const rejection = socket.emitted.find(
      (e) => e.event === "characterActionRejected",
    );
    expect(rejection).toBeDefined();
    expect(socket.emitted.find((e) => e.event === "characterUpdated")).toBeUndefined();
  });

  test("deleteCharacter deletes a character owned by the user", async () => {
    const store = fakeCharacterStore([characterFor(AUTHED_UID)]);
    const { socket, trigger } = setup(AUTHED_UID, store);
    trigger("deleteCharacter", {
      type: "deleteCharacter",
      character_id: CHARACTER_ID,
    });
    await flush();
    const response = socket.emitted.find((e) => e.event === "characterDeleted");
    expect(response).toBeDefined();
    const payload = response!.payload as { character: Character };
    expect(payload.character.character_id).toBe(CHARACTER_ID);
    expect(store.characters).toHaveLength(0);
  });

  test("deleteCharacter rejects a character owned by someone else", async () => {
    const store = fakeCharacterStore([characterFor(OTHER_UID)]);
    const { socket, trigger } = setup(AUTHED_UID, store);
    trigger("deleteCharacter", {
      type: "deleteCharacter",
      character_id: CHARACTER_ID,
    });
    await flush();
    const rejection = socket.emitted.find(
      (e) => e.event === "characterActionRejected",
    );
    expect(rejection).toBeDefined();
    expect(socket.emitted.find((e) => e.event === "characterDeleted")).toBeUndefined();
    expect(store.characters).toHaveLength(1);
  });

  test("deleteCharacter rejects a character that is currently in game", async () => {
    const store = fakeCharacterStore([characterFor(AUTHED_UID)]);
    const { socket, trigger, connectSocket, joinedCharacters } = setup(
      AUTHED_UID,
      store,
    );
    connectSocket(AUTHED_UID, "socket-2");
    joinedCharacters.set("socket-2", {
      character_id: CHARACTER_ID,
      character_name: "player_one",
      character_appearance: DefaultCharacterAppearance,
    });
    trigger("deleteCharacter", {
      type: "deleteCharacter",
      character_id: CHARACTER_ID,
    });
    await flush();
    const rejection = socket.emitted.find(
      (e) => e.event === "characterActionRejected",
    );
    expect(rejection).toBeDefined();
    expect((rejection!.payload as { reason: string }).reason).toContain(
      "currently in game",
    );
    expect(socket.emitted.find((e) => e.event === "characterDeleted")).toBeUndefined();
    expect(store.characters).toHaveLength(1);
  });

  test("deleteCharacter rejects an invalid request", async () => {
    const store = fakeCharacterStore([characterFor(AUTHED_UID)]);
    const { socket, trigger } = setup(AUTHED_UID, store);
    trigger("deleteCharacter", {
      type: "deleteCharacter",
      character_id: "not-a-uuid",
    });
    await flush();
    const rejection = socket.emitted.find(
      (e) => e.event === "characterActionRejected",
    );
    expect(rejection).toBeDefined();
    expect(store.characters).toHaveLength(1);
  });
});

describe("setupConnectionHandlers chat", () => {
  test("broadcasts a chat message from a player in a world to everyone", () => {
    const { trigger, joinedCharacters, broadcasts } = setup(AUTHED_UID);
    joinedCharacters.set("socket-1", {
      character_id: CHARACTER_ID,
      character_name: "player_one",
      character_appearance: DefaultCharacterAppearance,
    });

    trigger("sendChatMessage", {
      type: "sendChatMessage",
      message: "  hello world  ",
    });

    expect(broadcasts).toHaveLength(1);
    const event = createAnnounceChatMessageEventSchema(z).parse(
      broadcasts[0]!.payload,
    );
    expect(broadcasts[0]!.event).toBe("chatMessage");
    expect(event.uid).toBe(AUTHED_UID);
    expect(event.character_id).toBe(CHARACTER_ID);
    expect(event.character_name).toBe("player_one");
    expect(event.message).toBe("hello world");
  });

  test("ignores chat messages from a socket that has not joined a world", () => {
    const { trigger, broadcasts } = setup(AUTHED_UID);
    trigger("sendChatMessage", {
      type: "sendChatMessage",
      message: "hello from the lobby",
    });
    expect(broadcasts).toHaveLength(0);
  });

  test("ignores chat messages from a socket with no authenticated uid", () => {
    const { trigger, broadcasts } = setup(undefined);
    trigger("sendChatMessage", {
      type: "sendChatMessage",
      message: "hello",
    });
    expect(broadcasts).toHaveLength(0);
  });

  test("ignores an invalid (empty) chat message", () => {
    const { trigger, joinedCharacters, broadcasts } = setup(AUTHED_UID);
    joinedCharacters.set("socket-1", {
      character_id: CHARACTER_ID,
      character_name: "player_one",
      character_appearance: DefaultCharacterAppearance,
    });
    trigger("sendChatMessage", { type: "sendChatMessage", message: "   " });
    expect(broadcasts).toHaveLength(0);
  });

  test("chatPing acknowledges immediately", () => {
    const { trigger } = setup(AUTHED_UID);
    let acknowledged = false;
    trigger("chatPing", (): void => {
      acknowledged = true;
    });
    expect(acknowledged).toBe(true);
  });
});

describe("setupConnectionHandlers setTime", () => {
  /** Collect the acknowledgement a setTime handler responds with. */
  function ackCollector(): {
    ack: (response: SetTimeResponse) => void;
    responses: SetTimeResponse[];
  } {
    const responses: SetTimeResponse[] = [];
    return {
      ack: (response: SetTimeResponse): void => {
        responses.push(response);
      },
      responses,
    };
  }

  test("sets the time in every world when no world is named", async () => {
    const { trigger, setTimeCalls } = setup(AUTHED_UID, undefined, [AUTHED_UID]);
    const { ack, responses } = ackCollector();
    trigger("setTime", 0.25, undefined, ack);
    await flush();

    expect(setTimeCalls).toEqual([
      { daylight_cycle: 0.25, world: null, admin_uid: AUTHED_UID },
    ]);
    expect(responses).toEqual([
      { ok: true, daylight_cycle: 0.25, worlds: ["lorahworld", "other_world"] },
    ]);
  });

  test("sets the time in a single named world", async () => {
    const { trigger, setTimeCalls } = setup(AUTHED_UID, undefined, [AUTHED_UID]);
    const { ack, responses } = ackCollector();
    trigger("setTime", 0.75, "other_world", ack);
    await flush();

    expect(setTimeCalls).toEqual([
      { daylight_cycle: 0.75, world: "other_world", admin_uid: AUTHED_UID },
    ]);
    expect(responses).toEqual([
      { ok: true, daylight_cycle: 0.75, worlds: ["other_world"] },
    ]);
  });

  test("treats a null world as 'every world' (JSON drops an explicit undefined)", async () => {
    const { trigger, setTimeCalls } = setup(AUTHED_UID, undefined, [AUTHED_UID]);
    const { ack, responses } = ackCollector();
    trigger("setTime", 0.25, null, ack);
    await flush();

    expect(setTimeCalls[0]!.world).toBeNull();
    expect(responses[0]).toMatchObject({ ok: true });
  });

  test("rejects a world argument that is not a world id", async () => {
    const { trigger, setTimeCalls } = setup(AUTHED_UID, undefined, [AUTHED_UID]);
    const { ack, responses } = ackCollector();
    trigger("setTime", 0.25, 5, ack);
    await flush();

    expect(setTimeCalls).toHaveLength(0);
    expect(responses[0]).toMatchObject({ ok: false });
  });

  test("treats an acknowledgement sent in place of the world id as the ack", async () => {
    const { trigger, setTimeCalls } = setup(AUTHED_UID, undefined, [AUTHED_UID]);
    const { ack, responses } = ackCollector();
    trigger("setTime", 0.5, ack);
    await flush();

    expect(setTimeCalls[0]!.world).toBeNull();
    expect(responses[0]).toMatchObject({ ok: true, daylight_cycle: 0.5 });
  });

  test("refuses a player that is not an admin", async () => {
    const { trigger, setTimeCalls } = setup(AUTHED_UID, undefined, [OTHER_UID]);
    const { ack, responses } = ackCollector();
    trigger("setTime", 0.25, undefined, ack);
    await flush();

    expect(setTimeCalls).toHaveLength(0);
    expect(responses).toEqual([
      { ok: false, reason: "Only admins can set the time." },
    ]);
  });

  test("refuses a socket with no authenticated uid", async () => {
    const { trigger, setTimeCalls } = setup(undefined, undefined, [AUTHED_UID]);
    const { ack, responses } = ackCollector();
    trigger("setTime", 0.25, undefined, ack);
    await flush();

    expect(setTimeCalls).toHaveLength(0);
    expect(responses).toEqual([{ ok: false, reason: "Not authenticated." }]);
  });

  test.each([-0.5, 1.5, Number.NaN, "noon", null])(
    "rejects an invalid daylight cycle (%p) before touching any world",
    async (daylight_cycle) => {
      const { trigger, setTimeCalls } = setup(AUTHED_UID, undefined, [
        AUTHED_UID,
      ]);
      const { ack, responses } = ackCollector();
      trigger("setTime", daylight_cycle, undefined, ack);
      await flush();

      expect(setTimeCalls).toHaveLength(0);
      expect(responses[0]).toMatchObject({ ok: false });
    },
  );

  test("reports an unknown world instead of silently doing nothing", async () => {
    const { trigger } = setup(AUTHED_UID, undefined, [AUTHED_UID]);
    const { ack, responses } = ackCollector();
    trigger("setTime", 0.25, "no_such_world", ack);
    await flush();

    expect(responses).toEqual([
      { ok: false, reason: "Unknown world 'no_such_world'." },
    ]);
  });

  test("reports the phase a full-day value wraps around to", async () => {
    const { trigger } = setup(AUTHED_UID, undefined, [AUTHED_UID]);
    const { ack, responses } = ackCollector();
    trigger("setTime", 1, "lorahworld", ack);
    await flush();

    expect(responses[0]).toMatchObject({ ok: true, daylight_cycle: 0 });
  });

  test("does not require an acknowledgement callback", async () => {
    const { trigger, setTimeCalls } = setup(AUTHED_UID, undefined, [AUTHED_UID]);
    trigger("setTime", 0.25);
    await flush();
    expect(setTimeCalls).toHaveLength(1);
  });
});

describe("setupConnectionHandlers queryWorlds", () => {
  /** Collect the acknowledgement a queryWorlds handler responds with. */
  function ackCollector(): {
    ack: (response: QueryWorldsResponse) => void;
    responses: QueryWorldsResponse[];
  } {
    const responses: QueryWorldsResponse[] = [];
    return {
      ack: (response: QueryWorldsResponse): void => {
        responses.push(response);
      },
      responses,
    };
  }

  test("lists every stored world with its live state for an admin", async () => {
    const { trigger, loadedWorlds } = setup(AUTHED_UID, undefined, [
      AUTHED_UID,
    ]);
    loadedWorlds.set("lorahworld", { isActive: true, playerCount: 2 });
    const { ack, responses } = ackCollector();
    trigger("queryWorlds", ack);
    await flush();

    expect(responses).toHaveLength(1);
    const response = createQueryWorldsResponseSchema(z).parse(responses[0]);
    if (!response.ok) {
      throw new Error("Expected an ok queryWorlds response!");
    }
    expect(response.worlds).toHaveLength(2);
    const loaded = response.worlds.find((w) => w.world.id === "lorahworld");
    expect(loaded).toMatchObject({
      world: { time_epoch_ms: 1_000 },
      is_loaded: true,
      player_count: 2,
    });
    const unloaded = response.worlds.find((w) => w.world.id === "other_world");
    expect(unloaded).toMatchObject({
      world: { time_epoch_ms: 2_000 },
      is_loaded: false,
      player_count: 0,
    });
  });

  test("reports a terminating world as not loaded with no players", async () => {
    const { trigger, loadedWorlds } = setup(AUTHED_UID, undefined, [
      AUTHED_UID,
    ]);
    loadedWorlds.set("lorahworld", { isActive: false, playerCount: 1 });
    const { ack, responses } = ackCollector();
    trigger("queryWorlds", ack);
    await flush();

    expect(responses[0]).toMatchObject({ ok: true });
    const response = responses[0] as Extract<QueryWorldsResponse, { ok: true }>;
    const world = response.worlds.find((w) => w.world.id === "lorahworld");
    expect(world).toMatchObject({ is_loaded: false, player_count: 0 });
  });

  test("refuses a player that is not an admin without listing worlds", async () => {
    const { trigger, worldsListing } = setup(AUTHED_UID, undefined, [
      OTHER_UID,
    ]);
    const { ack, responses } = ackCollector();
    trigger("queryWorlds", ack);
    await flush();

    expect(worldsListing.calls).toBe(0);
    expect(responses).toEqual([
      { ok: false, reason: "Only admins can list worlds." },
    ]);
  });

  test("refuses a socket with no authenticated uid", async () => {
    const { trigger, worldsListing } = setup(undefined, undefined, [
      AUTHED_UID,
    ]);
    const { ack, responses } = ackCollector();
    trigger("queryWorlds", ack);
    await flush();

    expect(worldsListing.calls).toBe(0);
    expect(responses).toEqual([{ ok: false, reason: "Not authenticated." }]);
  });

  test("reports a failure to list worlds instead of staying silent", async () => {
    const { trigger, worldsListing } = setup(AUTHED_UID, undefined, [
      AUTHED_UID,
    ]);
    worldsListing.failure = new Error("db unavailable");
    const { ack, responses } = ackCollector();
    trigger("queryWorlds", ack);
    await flush();

    expect(responses).toEqual([
      { ok: false, reason: "Failed to list worlds." },
    ]);
  });

  test("ignores a queryWorlds without an acknowledgement callback", async () => {
    const { trigger, worldsListing } = setup(AUTHED_UID, undefined, [
      AUTHED_UID,
    ]);
    trigger("queryWorlds");
    await flush();
    expect(worldsListing.calls).toBe(0);
  });
});

describe("setupConnectionHandlers createWorld", () => {
  const REQUEST: CreateWorldRequest = {
    id: "new_world",
    name: "New World",
    terrain_generator: "test_flat_v1",
    atmosphere: "overworld",
    dungeon_portals: "enabled",
    building: "enabled",
    pvp: "enabled",
    mob_spawning: "no-mobs",
    mob_despawning: "never",
    inventory_on_death: "keep_all",
    ground_friction: 11,
    air_friction: 1.9,
  };

  /** Collect the acknowledgement a createWorld handler responds with. */
  function ackCollector(): {
    ack: (response: CreateWorldResponse) => void;
    responses: CreateWorldResponse[];
  } {
    const responses: CreateWorldResponse[] = [];
    return {
      ack: (response: CreateWorldResponse): void => {
        responses.push(response);
      },
      responses,
    };
  }

  test("creates a world for an admin, answering with the stored definition", async () => {
    const { trigger, createWorldCalls } = setup(AUTHED_UID, undefined, [
      AUTHED_UID,
    ]);
    const { ack, responses } = ackCollector();
    trigger("createWorld", REQUEST, ack);
    await flush();

    expect(createWorldCalls).toEqual([
      { request: REQUEST, admin_uid: AUTHED_UID },
    ]);
    expect(responses).toEqual([
      {
        ok: true,
        world: {
          type: "world-definition",
          ...REQUEST,
          time_epoch_ms: 3_000,
          time_override: null,
        },
      },
    ]);
  });

  test("passes the controller's refusal through", async () => {
    const { trigger, existingWorlds } = setup(AUTHED_UID, undefined, [
      AUTHED_UID,
    ]);
    existingWorlds.add(REQUEST.id);
    const { ack, responses } = ackCollector();
    trigger("createWorld", REQUEST, ack);
    await flush();

    expect(responses).toEqual([
      { ok: false, reason: "A world with id 'new_world' already exists." },
    ]);
  });

  test("refuses a player that is not an admin without creating anything", async () => {
    const { trigger, createWorldCalls } = setup(AUTHED_UID, undefined, [
      OTHER_UID,
    ]);
    const { ack, responses } = ackCollector();
    trigger("createWorld", REQUEST, ack);
    await flush();

    expect(createWorldCalls).toHaveLength(0);
    expect(responses).toEqual([
      { ok: false, reason: "Only admins can create worlds." },
    ]);
  });

  test("names the first invalid field of a rejected request", async () => {
    const { trigger, createWorldCalls } = setup(AUTHED_UID, undefined, [
      AUTHED_UID,
    ]);
    const { ack, responses } = ackCollector();
    trigger("createWorld", { ...REQUEST, id: "has spaces" }, ack);
    trigger("createWorld", undefined, ack);
    await flush();

    expect(createWorldCalls).toHaveLength(0);
    expect(responses).toEqual([
      {
        ok: false,
        reason:
          "Invalid createWorld request: id: World ID may only contain letters, digits, '-' and '_'.",
      },
      { ok: false, reason: "Invalid createWorld request: Required" },
    ]);
  });

  test("reports a creation failure instead of staying silent", async () => {
    const { trigger, worldCreation } = setup(AUTHED_UID, undefined, [
      AUTHED_UID,
    ]);
    worldCreation.failure = new Error("db unavailable");
    const { ack, responses } = ackCollector();
    trigger("createWorld", REQUEST, ack);
    await flush();

    expect(responses).toEqual([
      { ok: false, reason: "Failed to create the world." },
    ]);
  });

  test("ignores a createWorld without an acknowledgement callback", async () => {
    const { trigger, createWorldCalls } = setup(AUTHED_UID, undefined, [
      AUTHED_UID,
    ]);
    trigger("createWorld", REQUEST);
    await flush();
    expect(createWorldCalls).toHaveLength(0);
  });
});

describe("setupConnectionHandlers deleteWorld", () => {
  /** Collect the acknowledgement a deleteWorld handler responds with. */
  function ackCollector(): {
    ack: (response: DeleteWorldResponse) => void;
    responses: DeleteWorldResponse[];
  } {
    const responses: DeleteWorldResponse[] = [];
    return {
      ack: (response: DeleteWorldResponse): void => {
        responses.push(response);
      },
      responses,
    };
  }

  test("deletes a world for an admin, reporting the kicked players", async () => {
    const { trigger, deleteWorldCalls, worldDeletion } = setup(
      AUTHED_UID,
      undefined,
      [AUTHED_UID],
    );
    worldDeletion.kicked_players = 3;
    const { ack, responses } = ackCollector();
    trigger("deleteWorld", "other_world", ack);
    await flush();

    expect(deleteWorldCalls).toEqual([
      { world: "other_world", admin_uid: AUTHED_UID },
    ]);
    expect(responses).toEqual([
      {
        ok: true,
        world: "other_world",
        kicked_players: 3,
        world_regenerated: false,
      },
    ]);
  });

  test("reports the default world as regenerated after its deletion", async () => {
    const { trigger } = setup(AUTHED_UID, undefined, [AUTHED_UID]);
    const { ack, responses } = ackCollector();
    trigger("deleteWorld", "lorahworld", ack);
    await flush();

    expect(responses).toEqual([
      {
        ok: true,
        world: "lorahworld",
        kicked_players: 0,
        world_regenerated: true,
      },
    ]);
  });

  test("reports an unknown world instead of silently doing nothing", async () => {
    const { trigger } = setup(AUTHED_UID, undefined, [AUTHED_UID]);
    const { ack, responses } = ackCollector();
    trigger("deleteWorld", "no_such_world", ack);
    await flush();

    expect(responses).toEqual([
      { ok: false, reason: "Unknown world 'no_such_world'." },
    ]);
  });

  test("refuses a player that is not an admin without deleting anything", async () => {
    const { trigger, deleteWorldCalls } = setup(AUTHED_UID, undefined, [
      OTHER_UID,
    ]);
    const { ack, responses } = ackCollector();
    trigger("deleteWorld", "lorahworld", ack);
    await flush();

    expect(deleteWorldCalls).toHaveLength(0);
    expect(responses).toEqual([
      { ok: false, reason: "Only admins can delete worlds." },
    ]);
  });

  test("refuses a socket with no authenticated uid", async () => {
    const { trigger, deleteWorldCalls } = setup(undefined, undefined, [
      AUTHED_UID,
    ]);
    const { ack, responses } = ackCollector();
    trigger("deleteWorld", "lorahworld", ack);
    await flush();

    expect(deleteWorldCalls).toHaveLength(0);
    expect(responses).toEqual([{ ok: false, reason: "Not authenticated." }]);
  });

  test.each([5, "", null, undefined])(
    "rejects an invalid world id (%p) before touching any world",
    async (world) => {
      const { trigger, deleteWorldCalls } = setup(AUTHED_UID, undefined, [
        AUTHED_UID,
      ]);
      const { ack, responses } = ackCollector();
      trigger("deleteWorld", world, ack);
      await flush();

      expect(deleteWorldCalls).toHaveLength(0);
      expect(responses[0]).toMatchObject({ ok: false });
    },
  );

  test("reports a deletion failure instead of staying silent", async () => {
    const { trigger, worldDeletion } = setup(AUTHED_UID, undefined, [
      AUTHED_UID,
    ]);
    worldDeletion.failure = new Error("db unavailable");
    const { ack, responses } = ackCollector();
    trigger("deleteWorld", "lorahworld", ack);
    await flush();

    expect(responses).toEqual([
      { ok: false, reason: "Failed to delete the world." },
    ]);
  });

  test("ignores a deleteWorld without an acknowledgement callback", async () => {
    const { trigger, deleteWorldCalls } = setup(AUTHED_UID, undefined, [
      AUTHED_UID,
    ]);
    trigger("deleteWorld", "lorahworld");
    await flush();
    expect(deleteWorldCalls).toHaveLength(0);
  });
});

describe("setupConnectionHandlers queryServerConfig", () => {
  test("responds with a schema-valid serverConfig announcement", () => {
    const { socket, trigger } = setup(AUTHED_UID);
    trigger("queryServerConfig");
    const response = socket.emitted.find((e) => e.event === "serverConfig");
    expect(response).toBeDefined();
    const event = createAnnounceServerConfigEventSchema(z).parse(
      response!.payload,
    );
    expect(event.config).toEqual(TEST_SERVER_CONFIG);
    expect(event.server_timestamp).toBeGreaterThan(0);
  });
});

describe("setupConnectionHandlers queryServerPlayerList", () => {
  test("lists every authenticated user, with the character they joined with", async () => {
    const { socket, trigger, connectSocket, joinedCharacters } =
      setup(AUTHED_UID);
    connectSocket(OTHER_UID, "socket-2");
    joinedCharacters.set("socket-2", {
      character_id: CHARACTER_ID,
      character_name: "player_one",
      character_appearance: DefaultCharacterAppearance,
    });

    trigger("queryServerPlayerList");
    await flush();
    const response = socket.emitted.find((e) => e.event === "serverPlayerList");
    expect(response).toBeDefined();
    const event = createAnnounceServerPlayerListEventSchema(z).parse(
      response!.payload,
    );
    expect(event.players).toHaveLength(2);
    const inLobby = event.players.find((p) => p.uid === AUTHED_UID);
    expect(inLobby).toEqual({ uid: AUTHED_UID, is_admin: false });
    const inWorld = event.players.find((p) => p.uid === OTHER_UID);
    expect(inWorld).toEqual({
      uid: OTHER_UID,
      character_id: CHARACTER_ID,
      character_name: "player_one",
      character_appearance: DefaultCharacterAppearance,
      is_admin: false,
    });
  });

  test("collapses multiple sockets from the same user into one entry", async () => {
    const { socket, trigger, connectSocket, joinedCharacters } =
      setup(AUTHED_UID);
    connectSocket(AUTHED_UID, "socket-2");
    joinedCharacters.set("socket-2", {
      character_id: CHARACTER_ID,
      character_name: "player_one",
      character_appearance: DefaultCharacterAppearance,
    });

    trigger("queryServerPlayerList");
    await flush();
    const response = socket.emitted.find((e) => e.event === "serverPlayerList");
    const event = createAnnounceServerPlayerListEventSchema(z).parse(
      response!.payload,
    );
    expect(event.players).toHaveLength(1);
    expect(event.players[0]).toEqual({
      uid: AUTHED_UID,
      character_id: CHARACTER_ID,
      character_name: "player_one",
      character_appearance: DefaultCharacterAppearance,
      is_admin: false,
    });
  });

  test("omits sockets without an authenticated uid", async () => {
    const { socket, trigger, connectSocket } = setup(AUTHED_UID);
    connectSocket(undefined, "socket-2");

    trigger("queryServerPlayerList");
    await flush();
    const response = socket.emitted.find((e) => e.event === "serverPlayerList");
    const event = createAnnounceServerPlayerListEventSchema(z).parse(
      response!.payload,
    );
    expect(event.players).toHaveLength(1);
    expect(event.players[0]!.uid).toBe(AUTHED_UID);
  });

  test("flags admins so the lobby can badge them", async () => {
    const { socket, trigger, connectSocket, joinedCharacters } = setup(
      AUTHED_UID,
      fakeCharacterStore([characterFor(AUTHED_UID)]),
      [AUTHED_UID],
    );
    connectSocket(OTHER_UID, "socket-2");
    joinedCharacters.set("socket-2", {
      character_id: CHARACTER_ID,
      character_name: "player_one",
      character_appearance: DefaultCharacterAppearance,
    });

    trigger("queryServerPlayerList");
    await flush();
    const response = socket.emitted.find((e) => e.event === "serverPlayerList");
    const event = createAnnounceServerPlayerListEventSchema(z).parse(
      response!.payload,
    );
    expect(event.players.find((p) => p.uid === AUTHED_UID)?.is_admin).toBe(true);
    expect(event.players.find((p) => p.uid === OTHER_UID)?.is_admin).toBe(false);
  });
});

describe("setupConnectionHandlers swapWorld", () => {
  /** Collect the acknowledgement a swapWorld handler responds with. */
  function ackCollector(): {
    ack: (response: SwapWorldResponse) => void;
    responses: SwapWorldResponse[];
  } {
    const responses: SwapWorldResponse[] = [];
    return {
      ack: (response: SwapWorldResponse): void => {
        responses.push(response);
      },
      responses,
    };
  }

  test("initiates a swap for an admin, passing the create flag through", async () => {
    const { trigger, swapWorldCalls, socket } = setup(AUTHED_UID, undefined, [
      AUTHED_UID,
    ]);
    const { ack, responses } = ackCollector();
    trigger("swapWorld", "other_world", false, ack);
    await flush();

    expect(swapWorldCalls).toEqual([
      {
        socket_id: socket.id,
        uid: AUTHED_UID,
        world: "other_world",
        create: false,
      },
    ]);
    expect(responses).toEqual([
      { ok: true, world: "other_world", created: false },
    ]);
  });

  test("reports a brand new world as created when create is passed", async () => {
    const { trigger, swapWorldCalls } = setup(AUTHED_UID, undefined, [
      AUTHED_UID,
    ]);
    const { ack, responses } = ackCollector();
    trigger("swapWorld", "fresh_world", true, ack);
    await flush();

    expect(swapWorldCalls[0]?.create).toBe(true);
    expect(responses).toEqual([{ ok: true, world: "fresh_world", created: true }]);
  });

  test("tolerates a client that omits the create argument entirely", async () => {
    const { trigger, swapWorldCalls } = setup(AUTHED_UID, undefined, [
      AUTHED_UID,
    ]);
    const { ack, responses } = ackCollector();
    // Socket.IO strips the trailing ack callback into `create`'s position.
    trigger("swapWorld", "other_world", ack);
    await flush();

    expect(swapWorldCalls).toHaveLength(1);
    expect(swapWorldCalls[0]?.create).toBe(false);
    expect(responses).toEqual([
      { ok: true, world: "other_world", created: false },
    ]);
  });

  test("refuses non-admins without consulting the swap controller", async () => {
    const { trigger, swapWorldCalls } = setup(AUTHED_UID);
    const { ack, responses } = ackCollector();
    trigger("swapWorld", "other_world", false, ack);
    await flush();

    expect(swapWorldCalls).toHaveLength(0);
    expect(responses).toEqual([
      { ok: false, reason: "Only admins can swap worlds." },
    ]);
  });

  test("refuses an invalid world id before the admin check", async () => {
    const { trigger, swapWorldCalls } = setup(AUTHED_UID, undefined, [
      AUTHED_UID,
    ]);
    const { ack, responses } = ackCollector();
    trigger("swapWorld", "x".repeat(64), false, ack);
    await flush();

    expect(swapWorldCalls).toHaveLength(0);
    expect(responses).toHaveLength(1);
    expect(responses[0]!.ok).toBe(false);
  });

  test("refuses a socket with no authenticated uid", async () => {
    const { trigger, swapWorldCalls } = setup(undefined);
    const { ack, responses } = ackCollector();
    trigger("swapWorld", "other_world", false, ack);
    await flush();

    expect(swapWorldCalls).toHaveLength(0);
    expect(responses).toEqual([{ ok: false, reason: "Not authenticated." }]);
  });
});

describe("setupConnectionHandlers healPlayer", () => {
  function ackCollector(): {
    ack: (response: HealPlayerResponse) => void;
    responses: HealPlayerResponse[];
  } {
    const responses: HealPlayerResponse[] = [];
    return {
      ack: (response: HealPlayerResponse): void => {
        responses.push(response);
      },
      responses,
    };
  }

  test("heals the requester for an admin when no target is named", async () => {
    const { trigger, healPlayerCalls, socket } = setup(AUTHED_UID, undefined, [
      AUTHED_UID,
    ]);
    const { ack, responses } = ackCollector();
    trigger("healPlayer", {}, ack);
    await flush();

    expect(healPlayerCalls).toEqual([
      { socket_id: socket.id, admin_uid: AUTHED_UID },
    ]);
    expect(responses).toEqual([
      {
        ok: true,
        target: {
          uid: AUTHED_UID,
          character_name: "player_one",
          world: "lorahworld",
        },
        health: TEST_SERVER_CONFIG.max_health,
        max_health: TEST_SERVER_CONFIG.max_health,
      },
    ]);
  });

  test("passes a named target through", async () => {
    const { trigger, healPlayerCalls } = setup(AUTHED_UID, undefined, [
      AUTHED_UID,
    ]);
    const { ack, responses } = ackCollector();
    trigger("healPlayer", { target: "Bob the Builder" }, ack);
    await flush();

    expect(healPlayerCalls[0]?.target).toBe("Bob the Builder");
    expect(responses[0]?.ok).toBe(true);
  });

  test("tolerates a client that sends only the acknowledgement", async () => {
    const { trigger, healPlayerCalls } = setup(AUTHED_UID, undefined, [
      AUTHED_UID,
    ]);
    const { ack, responses } = ackCollector();
    trigger("healPlayer", ack);
    await flush();

    expect(healPlayerCalls).toHaveLength(1);
    expect(healPlayerCalls[0]?.target).toBeUndefined();
    expect(responses).toHaveLength(1);
    expect(responses[0]?.ok).toBe(true);
  });

  test("treats a null target as 'me'", async () => {
    const { trigger, healPlayerCalls } = setup(AUTHED_UID, undefined, [
      AUTHED_UID,
    ]);
    const { ack, responses } = ackCollector();
    trigger("healPlayer", { target: null }, ack);
    await flush();

    expect(healPlayerCalls).toHaveLength(1);
    expect(healPlayerCalls[0]?.target).toBeUndefined();
    expect(responses[0]?.ok).toBe(true);
  });

  test("refuses non-admins without consulting the controller", async () => {
    const { trigger, healPlayerCalls } = setup(AUTHED_UID);
    const { ack, responses } = ackCollector();
    trigger("healPlayer", {}, ack);
    await flush();

    expect(healPlayerCalls).toHaveLength(0);
    expect(responses).toEqual([
      { ok: false, reason: "Only admins can heal players." },
    ]);
  });

  test("refuses an invalid target before the admin check", async () => {
    const { trigger, healPlayerCalls } = setup(AUTHED_UID, undefined, [
      AUTHED_UID,
    ]);
    const { ack, responses } = ackCollector();
    trigger("healPlayer", { target: "x".repeat(200) }, ack);
    await flush();

    expect(healPlayerCalls).toHaveLength(0);
    expect(responses).toHaveLength(1);
    expect(responses[0]?.ok).toBe(false);
  });

  test("refuses a socket with no authenticated uid", async () => {
    const { trigger, healPlayerCalls } = setup(undefined);
    const { ack, responses } = ackCollector();
    trigger("healPlayer", {}, ack);
    await flush();

    expect(healPlayerCalls).toHaveLength(0);
    expect(responses).toEqual([{ ok: false, reason: "Not authenticated." }]);
  });
});

describe("setupConnectionHandlers giveItem", () => {
  function ackCollector(): {
    ack: (response: GiveItemResponse) => void;
    responses: GiveItemResponse[];
  } {
    const responses: GiveItemResponse[] = [];
    return {
      ack: (response: GiveItemResponse): void => {
        responses.push(response);
      },
      responses,
    };
  }

  test("gives one item to the requester for an admin by default", async () => {
    const { trigger, giveItemCalls, socket } = setup(AUTHED_UID, undefined, [
      AUTHED_UID,
    ]);
    const { ack, responses } = ackCollector();
    trigger("giveItem", { item_type_id: "dirt_block" }, ack);
    await flush();

    expect(giveItemCalls).toEqual([
      {
        socket_id: socket.id,
        admin_uid: AUTHED_UID,
        item_type_id: "dirt_block",
        quantity: 1,
      },
    ]);
    expect(responses).toEqual([
      {
        ok: true,
        target: {
          uid: AUTHED_UID,
          character_name: "player_one",
          world: "lorahworld",
        },
        item_type_id: "dirt_block",
        given: 1,
        remaining: 0,
      },
    ]);
  });

  test("passes quantity and a named target through", async () => {
    const { trigger, giveItemCalls } = setup(AUTHED_UID, undefined, [
      AUTHED_UID,
    ]);
    const { ack, responses } = ackCollector();
    trigger(
      "giveItem",
      { item_type_id: "fire_staff", quantity: 3, target: "bob" },
      ack,
    );
    await flush();

    expect(giveItemCalls[0]).toMatchObject({
      item_type_id: "fire_staff",
      quantity: 3,
      target: "bob",
    });
    expect(responses[0]).toMatchObject({ ok: true, given: 3 });
  });

  test("refuses an unknown item type before the admin check", async () => {
    const { trigger, giveItemCalls } = setup(AUTHED_UID, undefined, [
      AUTHED_UID,
    ]);
    const { ack, responses } = ackCollector();
    trigger("giveItem", { item_type_id: "diamond_sword" }, ack);
    await flush();

    expect(giveItemCalls).toHaveLength(0);
    expect(responses).toHaveLength(1);
    expect(responses[0]?.ok).toBe(false);
  });

  test("refuses a non-positive or fractional quantity", async () => {
    const { trigger, giveItemCalls } = setup(AUTHED_UID, undefined, [
      AUTHED_UID,
    ]);
    const zero = ackCollector();
    trigger("giveItem", { item_type_id: "dirt_block", quantity: 0 }, zero.ack);
    const fraction = ackCollector();
    trigger(
      "giveItem",
      { item_type_id: "dirt_block", quantity: 1.5 },
      fraction.ack,
    );
    await flush();

    expect(giveItemCalls).toHaveLength(0);
    expect(zero.responses[0]?.ok).toBe(false);
    expect(fraction.responses[0]?.ok).toBe(false);
  });

  test("refuses non-admins without consulting the controller", async () => {
    const { trigger, giveItemCalls } = setup(AUTHED_UID);
    const { ack, responses } = ackCollector();
    trigger("giveItem", { item_type_id: "dirt_block" }, ack);
    await flush();

    expect(giveItemCalls).toHaveLength(0);
    expect(responses).toEqual([
      { ok: false, reason: "Only admins can give items." },
    ]);
  });

  test("refuses a socket with no authenticated uid", async () => {
    const { trigger, giveItemCalls } = setup(undefined);
    const { ack, responses } = ackCollector();
    trigger("giveItem", { item_type_id: "dirt_block" }, ack);
    await flush();

    expect(giveItemCalls).toHaveLength(0);
    expect(responses).toEqual([{ ok: false, reason: "Not authenticated." }]);
  });
});

describe("setupConnectionHandlers placeBlock portal gating", () => {
  const placePortalRequest = (destination: string): PlaceBlockRequest => ({
    type: "placeBlock",
    uid: AUTHED_UID,
    position: [2, 0, 0],
    block_type: "PORTAL",
    inventory_slot: 0,
    portal_destination: destination,
    timestamp: 1,
  });

  test("forwards a portal placement once the destination checks out", async () => {
    const { trigger, portalPlacementChecks, placeBlockCalls, socket } =
      setup(AUTHED_UID);
    trigger("placeBlock", placePortalRequest("other_world"));
    await flush();

    expect(portalPlacementChecks).toEqual([
      { socket_id: socket.id, destination: "other_world" },
    ]);
    expect(placeBlockCalls).toHaveLength(1);
    expect(placeBlockCalls[0]!.portal_destination).toBe("other_world");
  });

  test("drops a portal placement the gate refuses", async () => {
    const { trigger, portalPlacement, placeBlockCalls } = setup(AUTHED_UID);
    portalPlacement.verdict = { ok: false, reason: "Unknown world 'gone'." };
    trigger("placeBlock", placePortalRequest("gone"));
    await flush();

    expect(placeBlockCalls).toHaveLength(0);
  });

  test("drops a portal placement with no destination at the schema", async () => {
    const { trigger, portalPlacementChecks, placeBlockCalls } = setup(AUTHED_UID);
    trigger("placeBlock", {
      type: "placeBlock",
      uid: AUTHED_UID,
      position: [2, 0, 0],
      block_type: "PORTAL",
      timestamp: 1,
    });
    await flush();

    expect(portalPlacementChecks).toHaveLength(0);
    expect(placeBlockCalls).toHaveLength(0);
  });

  test("forwards ordinary block placements without consulting the gate", async () => {
    const { trigger, portalPlacementChecks, placeBlockCalls } = setup(AUTHED_UID);
    trigger("placeBlock", {
      type: "placeBlock",
      uid: AUTHED_UID,
      position: [2, 0, 0],
      block_type: "STONE",
      inventory_slot: 0,
      timestamp: 1,
    });
    await flush();

    expect(portalPlacementChecks).toHaveLength(0);
    expect(placeBlockCalls).toHaveLength(1);
  });

  test("drops an ordinary placement that smuggles a portal destination", async () => {
    const { trigger, placeBlockCalls } = setup(AUTHED_UID);
    trigger("placeBlock", {
      type: "placeBlock",
      uid: AUTHED_UID,
      position: [2, 0, 0],
      block_type: "STONE",
      portal_destination: "other_world",
      timestamp: 1,
    });
    await flush();

    expect(placeBlockCalls).toHaveLength(0);
  });
});

describe("setupConnectionHandlers setMobSpawning", () => {
  function ackCollector(): {
    ack: (response: SetMobSpawningResponse) => void;
    responses: SetMobSpawningResponse[];
  } {
    const responses: SetMobSpawningResponse[] = [];
    return {
      ack: (response: SetMobSpawningResponse): void => {
        responses.push(response);
      },
      responses,
    };
  }

  test("sets mob spawning in every world when no world is named, reporting which were live", async () => {
    const { trigger, setMobSpawningCalls } = setup(AUTHED_UID, undefined, [AUTHED_UID]);
    const { ack, responses } = ackCollector();
    trigger("setMobSpawning", "peaceful", undefined, ack);
    await flush();

    expect(setMobSpawningCalls).toEqual([
      { mob_spawning: "peaceful", world: null, admin_uid: AUTHED_UID },
    ]);
    expect(responses).toEqual([
      {
        ok: true,
        mob_spawning: "peaceful",
        worlds: ["lorahworld", "other_world"],
        live_worlds: ["lorahworld"],
      },
    ]);
  });

  test("sets mob spawning in a single named world", async () => {
    const { trigger, setMobSpawningCalls } = setup(AUTHED_UID, undefined, [AUTHED_UID]);
    const { ack, responses } = ackCollector();
    trigger("setMobSpawning", "standard", "other_world", ack);
    await flush();

    expect(setMobSpawningCalls).toEqual([
      { mob_spawning: "standard", world: "other_world", admin_uid: AUTHED_UID },
    ]);
    expect(responses).toEqual([
      { ok: true, mob_spawning: "standard", worlds: ["other_world"], live_worlds: [] },
    ]);
  });

  test("accepts the no-mobs setting", async () => {
    const { trigger, setMobSpawningCalls } = setup(AUTHED_UID, undefined, [AUTHED_UID]);
    const { ack, responses } = ackCollector();
    trigger("setMobSpawning", "no-mobs", "other_world", ack);
    await flush();

    expect(setMobSpawningCalls).toEqual([
      { mob_spawning: "no-mobs", world: "other_world", admin_uid: AUTHED_UID },
    ]);
    expect(responses).toEqual([
      { ok: true, mob_spawning: "no-mobs", worlds: ["other_world"], live_worlds: [] },
    ]);
  });

  test("accepts the acknowledgement in the world's place (Socket.IO strips a trailing callback)", async () => {
    const { trigger, setMobSpawningCalls } = setup(AUTHED_UID, undefined, [AUTHED_UID]);
    const { ack, responses } = ackCollector();
    trigger("setMobSpawning", "peaceful", ack);
    await flush();

    expect(setMobSpawningCalls[0]!.world).toBeNull();
    expect(responses[0]).toMatchObject({ ok: true, worlds: ["lorahworld", "other_world"] });
  });

  test("refuses an unknown world", async () => {
    const { trigger } = setup(AUTHED_UID, undefined, [AUTHED_UID]);
    const { ack, responses } = ackCollector();
    trigger("setMobSpawning", "peaceful", "nowhere", ack);
    await flush();

    expect(responses).toEqual([{ ok: false, reason: "Unknown world 'nowhere'." }]);
  });

  test("rejects an unknown setting without consulting the controller", async () => {
    const { trigger, setMobSpawningCalls } = setup(AUTHED_UID, undefined, [AUTHED_UID]);
    const { ack, responses } = ackCollector();
    trigger("setMobSpawning", "hostile", undefined, ack);
    await flush();

    expect(setMobSpawningCalls).toHaveLength(0);
    expect(responses[0]).toMatchObject({ ok: false });
    expect((responses[0] as { reason: string }).reason).toContain("hostile");
  });

  test("refuses non-admins with a reason", async () => {
    const { trigger, setMobSpawningCalls } = setup(AUTHED_UID, undefined, []);
    const { ack, responses } = ackCollector();
    trigger("setMobSpawning", "peaceful", undefined, ack);
    await flush();

    expect(setMobSpawningCalls).toHaveLength(0);
    expect(responses).toEqual([
      { ok: false, reason: "Only admins can set mob spawning." },
    ]);
  });

  test("refuses an unauthenticated socket", async () => {
    const { trigger, setMobSpawningCalls } = setup(undefined, undefined, [AUTHED_UID]);
    const { ack, responses } = ackCollector();
    trigger("setMobSpawning", "peaceful", undefined, ack);
    await flush();

    expect(setMobSpawningCalls).toHaveLength(0);
    expect(responses).toEqual([{ ok: false, reason: "Not authenticated." }]);
  });
});

describe("setupConnectionHandlers suicide", () => {
  test("forwards a valid suicide request to the socket's world", () => {
    const { trigger, suicideCalls, socket } = setup(AUTHED_UID);
    trigger("suicide", { type: "suicide", uid: AUTHED_UID, timestamp: 1 });

    expect(suicideCalls).toEqual([
      {
        socket_id: socket.id,
        request: { type: "suicide", uid: AUTHED_UID, timestamp: 1 },
      },
    ]);
  });

  test("drops a malformed suicide request at the schema", () => {
    const { trigger, suicideCalls } = setup(AUTHED_UID);
    trigger("suicide", { type: "suicide", uid: "not-a-uuid", timestamp: 1 });
    trigger("suicide", { type: "suicide", uid: AUTHED_UID });
    trigger("suicide", {
      type: "suicide",
      uid: AUTHED_UID,
      timestamp: 1,
      target: OTHER_UID,
    });

    expect(suicideCalls).toHaveLength(0);
  });
});

describe("setupConnectionHandlers setItemAbility", () => {
  const request: SetItemAbilityRequest = {
    type: "setItemAbility",
    uid: AUTHED_UID,
    inventory_slot: 3,
    ability_slot: 1,
    skill_id: "ember_volley",
    timestamp: 1,
  };

  test("forwards a valid binding (or clearing) to the socket's world", () => {
    const { trigger, setItemAbilityCalls, socket } = setup(AUTHED_UID);
    trigger("setItemAbility", request);
    trigger("setItemAbility", { ...request, skill_id: null });

    expect(setItemAbilityCalls).toEqual([
      { socket_id: socket.id, request },
      { socket_id: socket.id, request: { ...request, skill_id: null } },
    ]);
  });

  test("drops a malformed binding at the schema", () => {
    const { trigger, setItemAbilityCalls } = setup(AUTHED_UID);
    trigger("setItemAbility", { ...request, skill_id: "not_a_skill" });
    trigger("setItemAbility", { ...request, ability_slot: 99 });
    trigger("setItemAbility", { ...request, inventory_slot: -1 });
    trigger("setItemAbility", { ...request, skill_id: undefined });

    expect(setItemAbilityCalls).toHaveLength(0);
  });
});

describe("setupConnectionHandlers chestTransfer", () => {
  const take: ChestTransferRequest = {
    type: "chestTransfer",
    uid: AUTHED_UID,
    position: [2, 0, -3],
    action: "take",
    slot: 4,
    timestamp: 1,
  };

  test("forwards takes, stores and take-alls to the socket's world", () => {
    const { trigger, chestTransferCalls, socket } = setup(AUTHED_UID);
    const store: ChestTransferRequest = { ...take, action: "store", slot: 39 };
    const takeAll: ChestTransferRequest = {
      type: "chestTransfer",
      uid: AUTHED_UID,
      position: [2, 0, -3],
      action: "take_all",
      timestamp: 1,
    };
    trigger("chestTransfer", take);
    trigger("chestTransfer", store);
    trigger("chestTransfer", takeAll);

    expect(chestTransferCalls).toEqual([
      { socket_id: socket.id, request: take },
      { socket_id: socket.id, request: store },
      { socket_id: socket.id, request: takeAll },
    ]);
  });

  test("drops a malformed transfer at the schema", () => {
    const { trigger, chestTransferCalls } = setup(AUTHED_UID);
    trigger("chestTransfer", { ...take, action: "steal" });
    trigger("chestTransfer", { ...take, slot: 40 });
    trigger("chestTransfer", { ...take, slot: undefined });
    trigger("chestTransfer", { ...take, action: "take_all" });
    trigger("chestTransfer", { ...take, position: [2.5, 0, -3] });
    trigger("chestTransfer", { ...take, uid: "not-a-uuid" });

    expect(chestTransferCalls).toHaveLength(0);
  });
});

describe("setupConnectionHandlers talkToNpc and chooseDialogOption", () => {
  const talk: TalkToNpcRequest = { type: "talkToNpc", uid: AUTHED_UID, npc_id: "elder_maren", timestamp: 1 };
  const reply: ChooseDialogOptionRequest = {
    type: "chooseDialogOption",
    uid: AUTHED_UID,
    npc_id: "elder_maren",
    node_id: "greet",
    choice: 2,
    timestamp: 1,
  };

  test("forwards a talk and a reply to the socket's world", () => {
    const { trigger, npcCalls, socket } = setup(AUTHED_UID);
    trigger("talkToNpc", talk);
    trigger("chooseDialogOption", reply);
    expect(npcCalls).toEqual([
      { socket_id: socket.id, request: talk },
      { socket_id: socket.id, request: reply },
    ]);
  });

  test("drops malformed ones at the schema", () => {
    const { trigger, npcCalls } = setup(AUTHED_UID);
    trigger("talkToNpc", { ...talk, npc_id: "Elder Maren!" });
    trigger("talkToNpc", { ...talk, npc_id: "" });
    trigger("chooseDialogOption", { ...reply, choice: -1 });
    trigger("chooseDialogOption", { ...reply, choice: 99 });
    trigger("chooseDialogOption", { ...reply, choice: 1.5 });
    trigger("chooseDialogOption", { ...reply, node_id: "" });
    trigger("chooseDialogOption", { ...reply, uid: "not-a-uuid" });
    expect(npcCalls).toHaveLength(0);
  });
});

describe("setupConnectionHandlers setWeather", () => {
  function ackCollector(): {
    ack: (response: SetWeatherResponse) => void;
    responses: SetWeatherResponse[];
  } {
    const responses: SetWeatherResponse[] = [];
    return {
      ack: (response: SetWeatherResponse): void => {
        responses.push(response);
      },
      responses,
    };
  }

  test("sets the weather in every loaded world when no world is named, reporting the ones that cannot have it", async () => {
    const { trigger, setWeatherCalls } = setup(AUTHED_UID, undefined, [AUTHED_UID]);
    const { ack, responses } = ackCollector();
    trigger("setWeather", "rain", undefined, ack);
    await flush();

    expect(setWeatherCalls).toEqual([
      { weather: "rain", world: null, admin_uid: AUTHED_UID },
    ]);
    expect(responses).toEqual([
      { ok: true, weather: "rain", worlds: ["lorahworld"], unsupported_worlds: ["dungeon"] },
    ]);
  });

  test("sets the weather in a single named world", async () => {
    const { trigger, setWeatherCalls } = setup(AUTHED_UID, undefined, [AUTHED_UID]);
    const { ack, responses } = ackCollector();
    trigger("setWeather", "cloudy", "lorahworld", ack);
    await flush();

    expect(setWeatherCalls).toEqual([
      { weather: "cloudy", world: "lorahworld", admin_uid: AUTHED_UID },
    ]);
    expect(responses).toEqual([
      { ok: true, weather: "cloudy", worlds: ["lorahworld"], unsupported_worlds: [] },
    ]);
  });

  test("accepts the acknowledgement in the world's place (Socket.IO strips a trailing callback)", async () => {
    const { trigger, setWeatherCalls } = setup(AUTHED_UID, undefined, [AUTHED_UID]);
    const { ack, responses } = ackCollector();
    trigger("setWeather", "clear", ack);
    await flush();

    expect(setWeatherCalls[0]!.world).toBeNull();
    expect(responses[0]).toMatchObject({ ok: true, worlds: ["lorahworld", "dungeon"] });
  });

  test("refuses a world whose atmosphere cannot have the weather", async () => {
    const { trigger } = setup(AUTHED_UID, undefined, [AUTHED_UID]);
    const { ack, responses } = ackCollector();
    trigger("setWeather", "rain", "dungeon", ack);
    await flush();

    expect(responses).toHaveLength(1);
    expect(responses[0]).toMatchObject({ ok: false });
    expect((responses[0] as { reason: string }).reason).toContain("dungeon");
  });

  test("refuses a world that is not loaded", async () => {
    const { trigger } = setup(AUTHED_UID, undefined, [AUTHED_UID]);
    const { ack, responses } = ackCollector();
    trigger("setWeather", "rain", "unloaded_world", ack);
    await flush();

    expect(responses[0]).toMatchObject({ ok: false });
    expect((responses[0] as { reason: string }).reason).toContain("not loaded");
  });

  test("rejects an unknown weather condition without consulting the controller", async () => {
    const { trigger, setWeatherCalls } = setup(AUTHED_UID, undefined, [AUTHED_UID]);
    const { ack, responses } = ackCollector();
    trigger("setWeather", "snow", undefined, ack);
    await flush();

    expect(setWeatherCalls).toHaveLength(0);
    expect(responses[0]).toMatchObject({ ok: false });
    expect((responses[0] as { reason: string }).reason).toContain("snow");
  });

  test("refuses non-admins with a reason", async () => {
    const { trigger, setWeatherCalls } = setup(AUTHED_UID, undefined, []);
    const { ack, responses } = ackCollector();
    trigger("setWeather", "rain", undefined, ack);
    await flush();

    expect(setWeatherCalls).toHaveLength(0);
    expect(responses).toEqual([
      { ok: false, reason: "Only admins can set the weather." },
    ]);
  });

  test("refuses an unauthenticated socket", async () => {
    const { trigger, setWeatherCalls } = setup(undefined, undefined, [AUTHED_UID]);
    const { ack, responses } = ackCollector();
    trigger("setWeather", "rain", undefined, ack);
    await flush();

    expect(setWeatherCalls).toHaveLength(0);
    expect(responses).toEqual([{ ok: false, reason: "Not authenticated." }]);
  });
});

describe("setupConnectionHandlers setInventoryOnDeath", () => {
  function ackCollector(): {
    ack: (response: SetInventoryOnDeathResponse) => void;
    responses: SetInventoryOnDeathResponse[];
  } {
    const responses: SetInventoryOnDeathResponse[] = [];
    return {
      ack: (response: SetInventoryOnDeathResponse): void => {
        responses.push(response);
      },
      responses,
    };
  }

  test("sets the rule in every world when no world is named, reporting which were live", async () => {
    const { trigger, setInventoryOnDeathCalls } = setup(AUTHED_UID, undefined, [AUTHED_UID]);
    const { ack, responses } = ackCollector();
    trigger("setInventoryOnDeath", "drop_all", undefined, ack);
    await flush();

    expect(setInventoryOnDeathCalls).toEqual([
      { inventory_on_death: "drop_all", world: null, admin_uid: AUTHED_UID },
    ]);
    expect(responses).toEqual([
      {
        ok: true,
        inventory_on_death: "drop_all",
        worlds: ["lorahworld", "other_world"],
        live_worlds: ["lorahworld"],
      },
    ]);
  });

  test("sets the rule in a single named world", async () => {
    const { trigger, setInventoryOnDeathCalls } = setup(AUTHED_UID, undefined, [AUTHED_UID]);
    const { ack, responses } = ackCollector();
    trigger("setInventoryOnDeath", "keep_equipment", "other_world", ack);
    await flush();

    expect(setInventoryOnDeathCalls).toEqual([
      { inventory_on_death: "keep_equipment", world: "other_world", admin_uid: AUTHED_UID },
    ]);
    expect(responses).toEqual([
      { ok: true, inventory_on_death: "keep_equipment", worlds: ["other_world"], live_worlds: [] },
    ]);
  });

  test("accepts the acknowledgement in the world's place", async () => {
    const { trigger, setInventoryOnDeathCalls } = setup(AUTHED_UID, undefined, [AUTHED_UID]);
    const { ack, responses } = ackCollector();
    trigger("setInventoryOnDeath", "keep_all", ack);
    await flush();

    expect(setInventoryOnDeathCalls[0]!.world).toBeNull();
    expect(responses[0]).toMatchObject({ ok: true, worlds: ["lorahworld", "other_world"] });
  });

  test("refuses an unknown world", async () => {
    const { trigger } = setup(AUTHED_UID, undefined, [AUTHED_UID]);
    const { ack, responses } = ackCollector();
    trigger("setInventoryOnDeath", "drop_all", "nowhere", ack);
    await flush();

    expect(responses).toEqual([{ ok: false, reason: "Unknown world 'nowhere'." }]);
  });

  test("rejects an unknown rule without consulting the controller", async () => {
    const { trigger, setInventoryOnDeathCalls } = setup(AUTHED_UID, undefined, [AUTHED_UID]);
    const { ack, responses } = ackCollector();
    trigger("setInventoryOnDeath", "drop_some", undefined, ack);
    await flush();

    expect(setInventoryOnDeathCalls).toHaveLength(0);
    expect(responses[0]).toMatchObject({ ok: false });
    expect((responses[0] as { reason: string }).reason).toContain("drop_some");
  });

  test("refuses non-admins with a reason", async () => {
    const { trigger, setInventoryOnDeathCalls } = setup(AUTHED_UID, undefined, []);
    const { ack, responses } = ackCollector();
    trigger("setInventoryOnDeath", "drop_all", undefined, ack);
    await flush();

    expect(setInventoryOnDeathCalls).toHaveLength(0);
    expect(responses).toEqual([
      { ok: false, reason: "Only admins can set what happens to inventories on death." },
    ]);
  });
});

describe("setupConnectionHandlers setBuilding", () => {
  function ackCollector(): {
    ack: (response: SetBuildingResponse) => void;
    responses: SetBuildingResponse[];
  } {
    const responses: SetBuildingResponse[] = [];
    return {
      ack: (response: SetBuildingResponse): void => {
        responses.push(response);
      },
      responses,
    };
  }

  test("switches building in every world when none is named, reporting which were live", async () => {
    const { trigger, setBuildingCalls } = setup(AUTHED_UID, undefined, [AUTHED_UID]);
    const { ack, responses } = ackCollector();
    trigger("setBuilding", "disabled", undefined, ack);
    await flush();

    expect(setBuildingCalls).toEqual([{ building: "disabled", world: null, admin_uid: AUTHED_UID }]);
    expect(responses).toEqual([
      {
        ok: true,
        building: "disabled",
        worlds: ["lorahworld", "other_world"],
        live_worlds: ["lorahworld"],
      },
    ]);
  });

  test("switches it in a single named world", async () => {
    const { trigger, setBuildingCalls } = setup(AUTHED_UID, undefined, [AUTHED_UID]);
    const { ack, responses } = ackCollector();
    trigger("setBuilding", "enabled", "other_world", ack);
    await flush();

    expect(setBuildingCalls).toEqual([
      { building: "enabled", world: "other_world", admin_uid: AUTHED_UID },
    ]);
    expect(responses).toEqual([
      { ok: true, building: "enabled", worlds: ["other_world"], live_worlds: [] },
    ]);
  });

  test("refuses an unknown world and an unknown setting", async () => {
    const { trigger, setBuildingCalls } = setup(AUTHED_UID, undefined, [AUTHED_UID]);
    const { ack, responses } = ackCollector();
    trigger("setBuilding", "disabled", "nowhere", ack);
    trigger("setBuilding", "creative", undefined, ack);
    await flush();

    // The bad setting never reaches the controller
    expect(setBuildingCalls).toHaveLength(1);
    expect(responses).toHaveLength(2);
    expect(responses).toContainEqual({ ok: false, reason: "Unknown world 'nowhere'." });
    expect(responses).toContainEqual({
      ok: false,
      reason: "Unknown building setting 'creative': expected one of enabled, disabled.",
    });
  });

  test("refuses non-admins with a reason", async () => {
    const { trigger, setBuildingCalls } = setup(AUTHED_UID, undefined, []);
    const { ack, responses } = ackCollector();
    trigger("setBuilding", "disabled", undefined, ack);
    await flush();

    expect(setBuildingCalls).toHaveLength(0);
    expect(responses).toEqual([{ ok: false, reason: "Only admins can switch building." }]);
  });
});

describe("setupConnectionHandlers setPvp", () => {
  function ackCollector(): {
    ack: (response: SetPvpResponse) => void;
    responses: SetPvpResponse[];
  } {
    const responses: SetPvpResponse[] = [];
    return {
      ack: (response: SetPvpResponse): void => {
        responses.push(response);
      },
      responses,
    };
  }

  test("switches PvP in every world when none is named, reporting which were live", async () => {
    const { trigger, setPvpCalls } = setup(AUTHED_UID, undefined, [AUTHED_UID]);
    const { ack, responses } = ackCollector();
    trigger("setPvp", "disabled", undefined, ack);
    await flush();

    expect(setPvpCalls).toEqual([{ pvp: "disabled", world: null, admin_uid: AUTHED_UID }]);
    expect(responses).toEqual([
      {
        ok: true,
        pvp: "disabled",
        worlds: ["lorahworld", "other_world"],
        live_worlds: ["lorahworld"],
      },
    ]);
  });

  test("switches it in a single named world", async () => {
    const { trigger, setPvpCalls } = setup(AUTHED_UID, undefined, [AUTHED_UID]);
    const { ack, responses } = ackCollector();
    trigger("setPvp", "enabled", "other_world", ack);
    await flush();

    expect(setPvpCalls).toEqual([{ pvp: "enabled", world: "other_world", admin_uid: AUTHED_UID }]);
    expect(responses).toEqual([
      { ok: true, pvp: "enabled", worlds: ["other_world"], live_worlds: [] },
    ]);
  });

  test("refuses an unknown world and an unknown setting", async () => {
    const { trigger, setPvpCalls } = setup(AUTHED_UID, undefined, [AUTHED_UID]);
    const { ack, responses } = ackCollector();
    trigger("setPvp", "disabled", "nowhere", ack);
    trigger("setPvp", "on", undefined, ack);
    await flush();

    // The bad setting never reaches the controller
    expect(setPvpCalls).toHaveLength(1);
    expect(responses).toHaveLength(2);
    expect(responses).toContainEqual({ ok: false, reason: "Unknown world 'nowhere'." });
    expect(responses).toContainEqual({
      ok: false,
      reason: "Unknown PvP setting 'on': expected one of enabled, disabled.",
    });
  });

  test("refuses non-admins with a reason", async () => {
    const { trigger, setPvpCalls } = setup(AUTHED_UID, undefined, []);
    const { ack, responses } = ackCollector();
    trigger("setPvp", "disabled", undefined, ack);
    await flush();

    expect(setPvpCalls).toHaveLength(0);
    expect(responses).toEqual([
      { ok: false, reason: "Only admins can set whether players may hurt each other." },
    ]);
  });
});

describe("setupConnectionHandlers setDungeonPortals", () => {
  function ackCollector(): {
    ack: (response: SetDungeonPortalsResponse) => void;
    responses: SetDungeonPortalsResponse[];
  } {
    const responses: SetDungeonPortalsResponse[] = [];
    return {
      ack: (response: SetDungeonPortalsResponse): void => {
        responses.push(response);
      },
      responses,
    };
  }

  test("sets the setting in every world when no world is named, reporting which were live", async () => {
    const { trigger, setDungeonPortalsCalls } = setup(AUTHED_UID, undefined, [AUTHED_UID]);
    const { ack, responses } = ackCollector();
    trigger("setDungeonPortals", "disabled", undefined, ack);
    await flush();

    expect(setDungeonPortalsCalls).toEqual([
      { dungeon_portals: "disabled", world: null, admin_uid: AUTHED_UID },
    ]);
    expect(responses).toEqual([
      {
        ok: true,
        dungeon_portals: "disabled",
        worlds: ["lorahworld", "other_world"],
        live_worlds: ["lorahworld"],
      },
    ]);
  });

  test("sets the setting in a single named world", async () => {
    const { trigger, setDungeonPortalsCalls } = setup(AUTHED_UID, undefined, [AUTHED_UID]);
    const { ack, responses } = ackCollector();
    trigger("setDungeonPortals", "enabled", "other_world", ack);
    await flush();

    expect(setDungeonPortalsCalls).toEqual([
      { dungeon_portals: "enabled", world: "other_world", admin_uid: AUTHED_UID },
    ]);
    expect(responses).toEqual([
      { ok: true, dungeon_portals: "enabled", worlds: ["other_world"], live_worlds: [] },
    ]);
  });

  test("refuses an unknown world (or a dungeon)", async () => {
    const { trigger } = setup(AUTHED_UID, undefined, [AUTHED_UID]);
    const { ack, responses } = ackCollector();
    trigger("setDungeonPortals", "enabled", "nowhere", ack);
    await flush();

    expect(responses).toEqual([
      {
        ok: false,
        reason: "Unknown world 'nowhere' (or it is a dungeon, where rifts never open).",
      },
    ]);
  });

  test("rejects an unknown setting without consulting the controller", async () => {
    const { trigger, setDungeonPortalsCalls } = setup(AUTHED_UID, undefined, [AUTHED_UID]);
    const { ack, responses } = ackCollector();
    trigger("setDungeonPortals", "sometimes", undefined, ack);
    await flush();

    expect(setDungeonPortalsCalls).toHaveLength(0);
    expect(responses[0]).toMatchObject({ ok: false });
    expect((responses[0] as { reason: string }).reason).toContain("sometimes");
  });

  test("refuses non-admins with a reason", async () => {
    const { trigger, setDungeonPortalsCalls } = setup(AUTHED_UID, undefined, []);
    const { ack, responses } = ackCollector();
    trigger("setDungeonPortals", "enabled", undefined, ack);
    await flush();

    expect(setDungeonPortalsCalls).toHaveLength(0);
    expect(responses).toEqual([
      { ok: false, reason: "Only admins can switch dungeon portals on or off." },
    ]);
  });
});

describe("setupConnectionHandlers openDungeonPortal", () => {
  function ackCollector(): {
    ack: (response: OpenDungeonPortalResponse) => void;
    responses: OpenDungeonPortalResponse[];
  } {
    const responses: OpenDungeonPortalResponse[] = [];
    return {
      ack: (response: OpenDungeonPortalResponse): void => {
        responses.push(response);
      },
      responses,
    };
  }

  test("opens a rift beside the requester, to the named dungeon", async () => {
    const { trigger, openDungeonPortalCalls, socket } = setup(AUTHED_UID, undefined, [AUTHED_UID]);
    const { ack, responses } = ackCollector();
    trigger("openDungeonPortal", { dungeon_type_id: "old_crypt" }, ack);
    await flush();

    expect(openDungeonPortalCalls).toEqual([
      { socket_id: socket.id, admin_uid: AUTHED_UID, dungeon_type_id: "old_crypt" },
    ]);
    expect(responses[0]).toMatchObject({ ok: true, dungeon_type_id: "old_crypt" });
  });

  test("rejects a dungeon that does not exist without consulting the controller", async () => {
    const { trigger, openDungeonPortalCalls } = setup(AUTHED_UID, undefined, [AUTHED_UID]);
    const { ack, responses } = ackCollector();
    trigger("openDungeonPortal", { dungeon_type_id: "the_pit" }, ack);
    await flush();

    expect(openDungeonPortalCalls).toHaveLength(0);
    expect(responses[0]).toMatchObject({ ok: false });
  });

  test("refuses non-admins with a reason", async () => {
    const { trigger, openDungeonPortalCalls } = setup(AUTHED_UID, undefined, []);
    const { ack, responses } = ackCollector();
    trigger("openDungeonPortal", {}, ack);
    await flush();

    expect(openDungeonPortalCalls).toHaveLength(0);
    expect(responses).toEqual([
      { ok: false, reason: "Only admins can open rifts to dungeons." },
    ]);
  });
});

describe("setupConnectionHandlers map editor tools", () => {
  function ackCollector<T>(): { ack: (response: T) => void; responses: T[] } {
    const responses: T[] = [];
    return {
      ack: (response: T): void => {
        responses.push(response);
      },
      responses,
    };
  }

  test("forwards a prefab placement for the requesting admin", async () => {
    const { trigger, placePrefabCalls, socket } = setup(AUTHED_UID, undefined, [AUTHED_UID]);
    const { ack, responses } = ackCollector<PlacePrefabResponse>();
    trigger("placePrefab", { prefab_id: "cottage", anchor: [3, 0, 4], rotation: 2, seed: 77 }, ack);
    await flush();

    expect(placePrefabCalls).toEqual([
      { socket_id: socket.id, admin_uid: AUTHED_UID, prefab_id: "cottage", anchor: [3, 0, 4], rotation: 2, seed: 77 },
    ]);
    expect(responses[0]).toMatchObject({ ok: true, prefab_id: "cottage" });
  });

  test("forwards a stroke of the terrain brush for the requesting admin", async () => {
    const { trigger, editTerrainCalls, socket } = setup(AUTHED_UID, undefined, [AUTHED_UID]);
    const { ack, responses } = ackCollector<EditTerrainResponse>();
    trigger("editTerrain", { tool: "flatten", center: [1.5, -2], radius: 4, level: 3 }, ack);
    await flush();

    expect(editTerrainCalls).toEqual([
      { socket_id: socket.id, admin_uid: AUTHED_UID, tool: "flatten", center: [1.5, -2], radius: 4, level: 3 },
    ]);
    expect(responses[0]).toMatchObject({ ok: true, tool: "flatten" });
  });

  test("rejects a malformed request without consulting the controller", async () => {
    const { trigger, placePrefabCalls, editTerrainCalls } = setup(AUTHED_UID, undefined, [AUTHED_UID]);
    const prefabs = ackCollector<PlacePrefabResponse>();
    const strokes = ackCollector<EditTerrainResponse>();
    trigger("placePrefab", { prefab_id: "palace", anchor: [3, 0, 4], rotation: 0, seed: 0 }, prefabs.ack);
    trigger("editTerrain", { tool: "raise", center: [0, 0], radius: 99 }, strokes.ack);
    await flush();

    expect(placePrefabCalls).toHaveLength(0);
    expect(editTerrainCalls).toHaveLength(0);
    expect(prefabs.responses[0]).toMatchObject({ ok: false });
    expect(strokes.responses[0]).toMatchObject({ ok: false });
  });

  test("refuses non-admins with a reason", async () => {
    const { trigger, placePrefabCalls, editTerrainCalls } = setup(AUTHED_UID, undefined, []);
    const prefabs = ackCollector<PlacePrefabResponse>();
    const strokes = ackCollector<EditTerrainResponse>();
    trigger("placePrefab", { prefab_id: "cottage", anchor: [3, 0, 4], rotation: 0, seed: 0 }, prefabs.ack);
    trigger("editTerrain", { tool: "raise", center: [0, 0], radius: 2 }, strokes.ack);
    await flush();

    expect(placePrefabCalls).toHaveLength(0);
    expect(editTerrainCalls).toHaveLength(0);
    expect(prefabs.responses).toEqual([{ ok: false, reason: "Only admins can use the map editor." }]);
    expect(strokes.responses).toEqual([{ ok: false, reason: "Only admins can use the map editor." }]);
  });
});

describe("setupConnectionHandlers sendServerAnnouncement", () => {
  function ackCollector(): {
    ack: (response: SendServerAnnouncementResponse) => void;
    responses: SendServerAnnouncementResponse[];
  } {
    const responses: SendServerAnnouncementResponse[] = [];
    return {
      ack: (response: SendServerAnnouncementResponse): void => {
        responses.push(response);
      },
      responses,
    };
  }

  test("sends an admin's trimmed message to everyone as a server message", async () => {
    const { trigger, broadcasts, connectSocket } = setup(
      AUTHED_UID,
      undefined,
      [AUTHED_UID],
    );
    // Two more users, one of them with a second tab open: 3 distinct players.
    connectSocket(OTHER_UID, "socket-2");
    connectSocket(OTHER_UID, "socket-3");
    connectSocket("55555555-5555-5555-5555-555555555555", "socket-4");
    const { ack, responses } = ackCollector();
    trigger("sendServerAnnouncement", { message: "  restart in 5 minutes  " }, ack);
    await flush();

    expect(broadcasts).toHaveLength(1);
    expect(broadcasts[0]!.event).toBe("serverMessage");
    const event = createAnnounceServerMessageEventSchema(z).parse(
      broadcasts[0]!.payload,
    );
    expect(event.message).toBe("restart in 5 minutes");
    expect(responses).toEqual([{ ok: true, recipients: 3 }]);
  });

  test("works from the lobby: the admin need not have joined a world", async () => {
    const { trigger, broadcasts } = setup(AUTHED_UID, undefined, [AUTHED_UID]);
    const { ack, responses } = ackCollector();
    trigger("sendServerAnnouncement", { message: "hello" }, ack);
    await flush();
    expect(broadcasts).toHaveLength(1);
    expect(responses).toEqual([{ ok: true, recipients: 1 }]);
  });

  test("refuses a player that is not an admin", async () => {
    const { trigger, broadcasts } = setup(AUTHED_UID, undefined, [OTHER_UID]);
    const { ack, responses } = ackCollector();
    trigger("sendServerAnnouncement", { message: "hello" }, ack);
    await flush();
    expect(broadcasts).toHaveLength(0);
    expect(responses).toEqual([
      { ok: false, reason: "Only admins can make announcements." },
    ]);
  });

  test("refuses a socket with no authenticated uid", async () => {
    const { trigger, broadcasts } = setup(undefined, undefined, [AUTHED_UID]);
    const { ack, responses } = ackCollector();
    trigger("sendServerAnnouncement", { message: "hello" }, ack);
    await flush();
    expect(broadcasts).toHaveLength(0);
    expect(responses).toEqual([{ ok: false, reason: "Not authenticated." }]);
  });

  test.each([{ message: "   " }, { message: "a".repeat(257) }, {}, undefined])(
    "rejects an invalid announcement (%p) without sending anything",
    async (request) => {
      const { trigger, broadcasts } = setup(AUTHED_UID, undefined, [AUTHED_UID]);
      const { ack, responses } = ackCollector();
      trigger("sendServerAnnouncement", request, ack);
      await flush();
      expect(broadcasts).toHaveLength(0);
      expect(responses[0]).toMatchObject({ ok: false });
    },
  );
});

describe("setupConnectionHandlers grantSkillExperience", () => {
  function ackCollector(): {
    ack: (response: GrantSkillExperienceResponse) => void;
    responses: GrantSkillExperienceResponse[];
  } {
    const responses: GrantSkillExperienceResponse[] = [];
    return {
      ack: (response: GrantSkillExperienceResponse): void => {
        responses.push(response);
      },
      responses,
    };
  }

  test("trains the requester's tree for an admin", async () => {
    const { trigger, grantSkillExperienceCalls, socket } = setup(
      AUTHED_UID,
      undefined,
      [AUTHED_UID],
    );
    const { ack, responses } = ackCollector();
    trigger("grantSkillExperience", { tree_id: "archery", amount: 50 }, ack);
    await flush();

    expect(grantSkillExperienceCalls).toEqual([
      {
        socket_id: socket.id,
        admin_uid: AUTHED_UID,
        tree_id: "archery",
        amount: 50,
      },
    ]);
    expect(responses[0]).toMatchObject({ ok: true, experience: 50 });
  });

  test("passes a named target through", async () => {
    const { trigger, grantSkillExperienceCalls } = setup(AUTHED_UID, undefined, [
      AUTHED_UID,
    ]);
    const { ack } = ackCollector();
    trigger(
      "grantSkillExperience",
      { tree_id: "archery", amount: 5, target: "Bob" },
      ack,
    );
    await flush();
    expect(grantSkillExperienceCalls[0]).toMatchObject({ target: "Bob" });
  });

  test("refuses an unknown tree or a non-positive amount", async () => {
    const { trigger, grantSkillExperienceCalls } = setup(AUTHED_UID, undefined, [
      AUTHED_UID,
    ]);
    const unknownTree = ackCollector();
    trigger(
      "grantSkillExperience",
      { tree_id: "swordplay", amount: 5 },
      unknownTree.ack,
    );
    const zero = ackCollector();
    trigger("grantSkillExperience", { tree_id: "archery", amount: 0 }, zero.ack);
    await flush();
    expect(grantSkillExperienceCalls).toHaveLength(0);
    expect(unknownTree.responses[0]?.ok).toBe(false);
    expect(zero.responses[0]?.ok).toBe(false);
  });

  test("refuses a player who is not an admin", async () => {
    const { trigger, grantSkillExperienceCalls } = setup(AUTHED_UID);
    const { ack, responses } = ackCollector();
    trigger("grantSkillExperience", { tree_id: "archery", amount: 5 }, ack);
    await flush();
    expect(grantSkillExperienceCalls).toHaveLength(0);
    expect(responses).toEqual([
      { ok: false, reason: "Only admins can grant skill experience." },
    ]);
  });
});

describe("setupConnectionHandlers grantLoadout", () => {
  function ackCollector(): {
    ack: (response: GrantLoadoutResponse) => void;
    responses: GrantLoadoutResponse[];
  } {
    const responses: GrantLoadoutResponse[] = [];
    return {
      ack: (response: GrantLoadoutResponse): void => {
        responses.push(response);
      },
      responses,
    };
  }

  test("empowers the requester for an admin", async () => {
    const { trigger, grantLoadoutCalls, socket } = setup(
      AUTHED_UID,
      undefined,
      [AUTHED_UID],
    );
    const { ack, responses } = ackCollector();
    trigger("grantLoadout", {}, ack);
    await flush();

    expect(grantLoadoutCalls).toEqual([
      { socket_id: socket.id, admin_uid: AUTHED_UID },
    ]);
    expect(responses[0]).toMatchObject({ ok: true, skill_trees: ["archery"] });
  });

  test("reads a missing request as the requester", async () => {
    const { trigger, grantLoadoutCalls } = setup(AUTHED_UID, undefined, [
      AUTHED_UID,
    ]);
    const { ack, responses } = ackCollector();
    trigger("grantLoadout", undefined, ack);
    await flush();
    expect(grantLoadoutCalls).toHaveLength(1);
    expect(grantLoadoutCalls[0]?.target).toBeUndefined();
    expect(responses[0]?.ok).toBe(true);
  });

  test("passes a named target through", async () => {
    const { trigger, grantLoadoutCalls } = setup(AUTHED_UID, undefined, [
      AUTHED_UID,
    ]);
    const { ack } = ackCollector();
    trigger("grantLoadout", { target: "Bob" }, ack);
    await flush();
    expect(grantLoadoutCalls[0]).toMatchObject({ target: "Bob" });
  });

  test("refuses unexpected fields", async () => {
    const { trigger, grantLoadoutCalls } = setup(AUTHED_UID, undefined, [
      AUTHED_UID,
    ]);
    const { ack, responses } = ackCollector();
    trigger("grantLoadout", { target: "Bob", invulnerable: true }, ack);
    await flush();
    expect(grantLoadoutCalls).toHaveLength(0);
    expect(responses[0]?.ok).toBe(false);
  });

  test("refuses a player who is not an admin", async () => {
    const { trigger, grantLoadoutCalls } = setup(AUTHED_UID);
    const { ack, responses } = ackCollector();
    trigger("grantLoadout", {}, ack);
    await flush();
    expect(grantLoadoutCalls).toHaveLength(0);
    expect(responses).toEqual([
      { ok: false, reason: "Only admins can hand out the loadout." },
    ]);
  });
});

describe("setupConnectionHandlers setGodMode", () => {
  function ackCollector(): {
    ack: (response: SetGodModeResponse) => void;
    responses: SetGodModeResponse[];
  } {
    const responses: SetGodModeResponse[] = [];
    return { ack: (response) => void responses.push(response), responses };
  }

  test("passes an admin's on/off and target through to the controller", async () => {
    const { trigger, setGodModeCalls, socket } = setup(AUTHED_UID, undefined, [AUTHED_UID]);
    const { ack, responses } = ackCollector();
    trigger("setGodMode", {}, ack);
    trigger("setGodMode", { enabled: false, target: "Bob" }, ack);
    await flush();
    expect(setGodModeCalls).toEqual([
      { socket_id: socket.id, admin_uid: AUTHED_UID },
      { socket_id: socket.id, admin_uid: AUTHED_UID, target: "Bob", enabled: false },
    ]);
    expect(responses.map((response) => response.ok)).toEqual([true, true]);
  });

  test("refuses anything but on/off and a target", async () => {
    const { trigger, setGodModeCalls } = setup(AUTHED_UID, undefined, [AUTHED_UID]);
    const { ack, responses } = ackCollector();
    trigger("setGodMode", { enabled: "yes" }, ack);
    await flush();
    expect(setGodModeCalls).toHaveLength(0);
    expect(responses[0]?.ok).toBe(false);
  });

  test("refuses a player who is not an admin", async () => {
    const { trigger, setGodModeCalls } = setup(AUTHED_UID);
    const { ack, responses } = ackCollector();
    trigger("setGodMode", {}, ack);
    await flush();
    expect(setGodModeCalls).toHaveLength(0);
    expect(responses).toEqual([{ ok: false, reason: "Only admins can use god mode." }]);
  });
});

describe("setupConnectionHandlers setGameMode", () => {
  function ackCollector(): {
    ack: (response: SetGameModeResponse) => void;
    responses: SetGameModeResponse[];
  } {
    const responses: SetGameModeResponse[] = [];
    return { ack: (response) => void responses.push(response), responses };
  }

  test("passes an admin's game mode and target through to the controller", async () => {
    const { trigger, setGameModeCalls, socket } = setup(AUTHED_UID, undefined, [AUTHED_UID]);
    const { ack, responses } = ackCollector();
    trigger("setGameMode", { game_mode: "spectator" }, ack);
    trigger("setGameMode", { game_mode: "survival", target: "Bob" }, ack);
    await flush();
    expect(setGameModeCalls).toEqual([
      { socket_id: socket.id, admin_uid: AUTHED_UID, game_mode: "spectator" },
      { socket_id: socket.id, admin_uid: AUTHED_UID, game_mode: "survival", target: "Bob" },
    ]);
    expect(responses.map((response) => response.ok)).toEqual([true, true]);
  });

  test("refuses a missing or unknown game mode", async () => {
    const { trigger, setGameModeCalls } = setup(AUTHED_UID, undefined, [AUTHED_UID]);
    const { ack, responses } = ackCollector();
    trigger("setGameMode", {}, ack);
    trigger("setGameMode", { game_mode: "creative" }, ack);
    await flush();
    expect(setGameModeCalls).toHaveLength(0);
    expect(responses.map((response) => response.ok)).toEqual([false, false]);
  });

  test("refuses a player who is not an admin", async () => {
    const { trigger, setGameModeCalls } = setup(AUTHED_UID);
    const { ack, responses } = ackCollector();
    trigger("setGameMode", { game_mode: "spectator" }, ack);
    await flush();
    expect(setGameModeCalls).toHaveLength(0);
    expect(responses).toEqual([{ ok: false, reason: "Only admins can change game modes." }]);
  });
});

describe("setupConnectionHandlers queryServerPerformance", () => {
  function ackCollector(): {
    ack: (response: QueryServerPerformanceResponse) => void;
    responses: QueryServerPerformanceResponse[];
  } {
    const responses: QueryServerPerformanceResponse[] = [];
    return { ack: (response) => void responses.push(response), responses };
  }

  test("answers an admin with the server's latest performance report", async () => {
    const { trigger } = setup(AUTHED_UID, undefined, [AUTHED_UID]);
    const { ack, responses } = ackCollector();
    trigger("queryServerPerformance", ack);
    await flush();
    expect(responses).toEqual([{ ok: true, report: FAKE_PERF_REPORT }]);
    expect(createQueryServerPerformanceResponseSchema(z).safeParse(responses[0]).success).toBe(true);
  });

  test("refuses a player that is not an admin", async () => {
    const { trigger } = setup(AUTHED_UID, undefined, [OTHER_UID]);
    const { ack, responses } = ackCollector();
    trigger("queryServerPerformance", ack);
    await flush();
    expect(responses).toEqual([
      { ok: false, reason: "Only admins can read the server's performance report." },
    ]);
  });
});

describe("setupConnectionHandlers queryServerPlayerList whereabouts", () => {
  test("names the world each playing player is in", async () => {
    const { socket, trigger, connectSocket, joinedCharacters, joinedWorlds } =
      setup(AUTHED_UID);
    connectSocket(OTHER_UID, "socket-2");
    joinedCharacters.set("socket-2", {
      character_id: CHARACTER_ID,
      character_name: "player_one",
      character_appearance: DefaultCharacterAppearance,
    });
    joinedWorlds.set("socket-2", "other_world");

    trigger("queryServerPlayerList");
    await flush();
    const response = socket.emitted.find((e) => e.event === "serverPlayerList");
    const event = createAnnounceServerPlayerListEventSchema(z).parse(response!.payload);
    expect(event.players.find((p) => p.uid === OTHER_UID)?.world).toBe("other_world");
    // Still in the lobby: no world
    expect(event.players.find((p) => p.uid === AUTHED_UID)?.world).toBeUndefined();
  });

  test("keeps a spectator's world to itself", async () => {
    const { socket, trigger, connectSocket, joinedCharacters, joinedWorlds, gameModes } =
      setup(AUTHED_UID);
    connectSocket(OTHER_UID, "socket-2");
    joinedCharacters.set("socket-2", {
      character_id: CHARACTER_ID,
      character_name: "player_one",
      character_appearance: DefaultCharacterAppearance,
    });
    joinedWorlds.set("socket-2", "lorahworld");
    gameModes.set(OTHER_UID, "spectator");

    trigger("queryServerPlayerList");
    await flush();
    const response = socket.emitted.find((e) => e.event === "serverPlayerList");
    const event = createAnnounceServerPlayerListEventSchema(z).parse(response!.payload);
    const spectator = event.players.find((p) => p.uid === OTHER_UID);
    expect(spectator?.character_name).toBe("player_one");
    expect(spectator?.world).toBeUndefined();
  });
});

describe("setupConnectionHandlers player list updates", () => {
  test("a connection and a disconnection each ask for the list to go out again", () => {
    const { connectSocket, playerListSchedules } = setup(AUTHED_UID);
    // The setup's own socket connected
    expect(playerListSchedules.count).toBe(1);
    const other = connectSocket(OTHER_UID, "socket-2");
    expect(playerListSchedules.count).toBe(2);
    other.handlers.get("disconnect")!("transport close");
    expect(playerListSchedules.count).toBe(3);
  });
});

describe("setupConnectionHandlers sendPrivateMessage", () => {
  const SENDER_CHARACTER: IJoinedCharacterReference = {
    character_id: CHARACTER_ID,
    character_name: "Lorah",
    character_appearance: DefaultCharacterAppearance,
  };
  const RECIPIENT_CHARACTER: IJoinedCharacterReference = {
    character_id: "55555555-5555-5555-5555-555555555555",
    character_name: "Sir Wren",
    character_appearance: DefaultCharacterAppearance,
  };
  const BYSTANDER_UID = "66666666-6666-6666-6666-666666666666";

  /** The sender (socket-1, in a world), the recipient in a world and in the lobby, a bystander. */
  function whisperSetup() {
    const harness = setup(AUTHED_UID);
    harness.joinedCharacters.set("socket-1", SENDER_CHARACTER);
    const recipient = harness.connectSocket(OTHER_UID, "socket-2");
    harness.joinedCharacters.set("socket-2", RECIPIENT_CHARACTER);
    // The recipient's other tab, still in the lobby
    const recipientLobby = harness.connectSocket(OTHER_UID, "socket-3");
    // The sender's other tab, in the lobby too
    const senderLobby = harness.connectSocket(AUTHED_UID, "socket-4");
    const bystander = harness.connectSocket(BYSTANDER_UID, "socket-5");
    harness.joinedCharacters.set("socket-5", {
      ...RECIPIENT_CHARACTER,
      character_id: "77777777-7777-7777-7777-777777777777",
      character_name: "Bystander",
    });
    return { ...harness, recipient, recipientLobby, senderLobby, bystander };
  }

  function whispersTo(socket: FakeSocket): unknown[] {
    return socket.emitted.filter((e) => e.event === "privateMessage").map((e) => e.payload);
  }

  test("reaches every connection of both players and nobody else", () => {
    const { trigger, socket, recipient, recipientLobby, senderLobby, bystander, broadcasts } =
      whisperSetup();
    const responses: SendPrivateMessageResponse[] = [];
    trigger(
      "sendPrivateMessage",
      { to: "sir wren", message: "  meet me at the well  " },
      (response: SendPrivateMessageResponse) => responses.push(response),
    );

    expect(responses).toEqual([
      { ok: true, to: { uid: OTHER_UID, character_name: "Sir Wren" } },
    ]);
    const whisper = createAnnouncePrivateMessageEventSchema(z).parse(whispersTo(recipient)[0]);
    expect(whisper.from).toEqual({ uid: AUTHED_UID, character_name: "Lorah" });
    expect(whisper.to).toEqual({ uid: OTHER_UID, character_name: "Sir Wren" });
    expect(whisper.message).toBe("meet me at the well");
    for (const tab of [socket, recipient, recipientLobby, senderLobby]) {
      expect(whispersTo(tab)).toHaveLength(1);
    }
    expect(whispersTo(bystander)).toHaveLength(0);
    // Never broadcast to the whole server
    expect(broadcasts.filter((b) => b.event === "privateMessage")).toHaveLength(0);
  });

  test("finds the recipient by uid too", () => {
    const { trigger, recipient } = whisperSetup();
    const responses: SendPrivateMessageResponse[] = [];
    trigger("sendPrivateMessage", { to: OTHER_UID, message: "hi" }, (r: SendPrivateMessageResponse) =>
      responses.push(r),
    );
    expect(responses[0]?.ok).toBe(true);
    expect(whispersTo(recipient)).toHaveLength(1);
  });

  test("refuses a recipient who is not playing", () => {
    const { trigger, recipient } = whisperSetup();
    const responses: SendPrivateMessageResponse[] = [];
    trigger("sendPrivateMessage", { to: "Nobody", message: "hi" }, (r: SendPrivateMessageResponse) =>
      responses.push(r),
    );
    expect(responses).toEqual([
      { ok: false, reason: "No player named 'Nobody' is playing right now." },
    ]);
    expect(whispersTo(recipient)).toHaveLength(0);
  });

  test("refuses a whisper to oneself", () => {
    const { trigger, socket } = whisperSetup();
    const responses: SendPrivateMessageResponse[] = [];
    trigger("sendPrivateMessage", { to: "LORAH", message: "hi" }, (r: SendPrivateMessageResponse) =>
      responses.push(r),
    );
    expect(responses).toEqual([{ ok: false, reason: "You cannot whisper to yourself." }]);
    expect(whispersTo(socket)).toHaveLength(0);
  });

  test("refuses a sender still in the lobby", () => {
    const { senderLobby, recipient } = whisperSetup();
    const responses: SendPrivateMessageResponse[] = [];
    senderLobby.handlers.get("sendPrivateMessage")!(
      { to: "Sir Wren", message: "hi" },
      (r: SendPrivateMessageResponse) => responses.push(r),
    );
    expect(responses).toEqual([{ ok: false, reason: "Join the game to send whispers." }]);
    expect(whispersTo(recipient)).toHaveLength(0);
  });

  test("refuses an empty or overlong whisper", () => {
    const { trigger, recipient } = whisperSetup();
    const responses: SendPrivateMessageResponse[] = [];
    const collect = (r: SendPrivateMessageResponse): void => {
      responses.push(r);
    };
    trigger("sendPrivateMessage", { to: "Sir Wren", message: "   " }, collect);
    trigger("sendPrivateMessage", { to: "Sir Wren", message: "a".repeat(257) }, collect);
    trigger("sendPrivateMessage", { message: "hi" }, collect);
    expect(responses.map((r) => r.ok)).toEqual([false, false, false]);
    expect(whispersTo(recipient)).toHaveLength(0);
  });

  test("refuses a socket with no authenticated uid", () => {
    const { connectSocket } = whisperSetup();
    const anonymous = connectSocket(undefined, "socket-9");
    const responses: SendPrivateMessageResponse[] = [];
    anonymous.handlers.get("sendPrivateMessage")!(
      { to: "Sir Wren", message: "hi" },
      (r: SendPrivateMessageResponse) => responses.push(r),
    );
    expect(responses).toEqual([{ ok: false, reason: "Not authenticated." }]);
  });

  test("still whispers for a client that sent no acknowledgement", () => {
    const { trigger, recipient } = whisperSetup();
    trigger("sendPrivateMessage", { to: "Sir Wren", message: "hi" });
    expect(whispersTo(recipient)).toHaveLength(1);
  });
});

describe("setupConnectionHandlers playEmote", () => {
  test("forwards a valid emote into the socket's world", () => {
    const { trigger, emoteCalls, socket } = setup(AUTHED_UID);
    const request: PlayEmoteRequest = {
      type: "playEmote",
      uid: AUTHED_UID,
      emote_id: "wave",
      facing_yaw: 0.75,
      timestamp: 1,
    };
    trigger("playEmote", request);
    expect(emoteCalls).toEqual([{ socket_id: socket.id, request }]);
  });

  test("drops an emote that is not in the registry", () => {
    const { trigger, emoteCalls } = setup(AUTHED_UID);
    trigger("playEmote", { type: "playEmote", uid: AUTHED_UID, emote_id: "moonwalk", facing_yaw: 0, timestamp: 1 });
    expect(emoteCalls).toHaveLength(0);
  });

  test("drops an emote without a usable facing", () => {
    const { trigger, emoteCalls } = setup(AUTHED_UID);
    trigger("playEmote", { type: "playEmote", uid: AUTHED_UID, emote_id: "wave", timestamp: 1 });
    trigger("playEmote", { type: "playEmote", uid: AUTHED_UID, emote_id: "wave", facing_yaw: Number.NaN, timestamp: 1 });
    expect(emoteCalls).toHaveLength(0);
  });
});
