import { scheduleNextTick } from "./schedule-next-tick";
import gameTick from "./game-tick";
import type { ILorahworldServerGameState } from "@lorahworld/common/GameState";
import type { WorldJoinRequest } from "@lorahworld/common/JoinGameRequest";
import type { IGameLoop } from "./IGameLoop";
import type { TGameTickInput, IGameTickHooks } from "./TGameTickEvaluator";
import type { ClientControlsInput } from "@lorahworld/common/ClientControlsInput";
import type { IGameTickStateBroadcaster } from "./IGameTickStateBroadcaster";
import type { LorahworldServerConfig } from "@lorahworld/common/LorahworldServerConfig";
import type { ISetupGameLoopEventListeners } from "./ISetupGameLoopEventListeners";
import type { ILogger } from "@lorahworld/common/ILogger";
import type { StampedQueryTerrainRequest } from "@lorahworld/common/Terrain";
import type {
  StartBreakingBlockRequest,
  StopBreakingBlockRequest,
  TillSoilRequest,
  PlantSeedRequest,
  HarvestBlockRequest,
  ChestTransferRequest,
  CastSpellRequest,
  DropInventoryItemRequest,
  ConsumeInventoryItemRequest,
  CraftItemRequest,
  TalkToNpcRequest,
  ShearMobRequest,
  CastFishingLineRequest,
  ReelFishingLineRequest,
  SleepInBedRequest,
  DyeItemRequest,
  ChooseDialogOptionRequest,
  SuicideRequest,
  PlayEmoteRequest,
  MeleeAttackRequest,
  MoveInventoryItemRequest,
  EquipItemRequest,
  UnequipItemRequest,
  SelectHeldItemRequest,
  PlaceBlockRequest,
  PlayerLeftEvent,
  StartDrawingBowRequest,
  ReleaseBowRequest,
  SpendSkillPointRequest,
  ResetSkillTreeRequest,
  SetItemAbilityRequest,
} from "@lorahworld/common/SocketEvents";
import type {
  DungeonPortalsSetting,
  InventoryOnDeathSetting,
  BuildingSetting,
  MobSpawningSetting,
  PvpSetting,
  WorldId,
} from "@lorahworld/common/WorldDefinition";
import type { TAdminPlayerCommand, TAdminWorldCommand } from "@lorahworld/common/GameState";
import type { WeatherCondition } from "@lorahworld/common/Atmosphere";
import type { IGameLoopProfiler } from "./IGameLoopProfiler";
import { DEFAULT_CHUNK_PRELOAD_BUDGET_MS } from "./preload-chunks";
import { DEFAULT_TERRAIN_QUERY_BUDGET_MS, TerrainQueryQueue } from "./terrain-queries";
import { BroadcastInterest } from "./interest";

export interface IGameLoopConstructorOpts {
  config: LorahworldServerConfig;
  world_id: WorldId;
  // The terrain generator the world is stored with (worlds row); the loop
  // falls back to config.default_terrain_generator when unset.
  terrain_generator?: string;
  // Unix timestamp (ms) the world's clock started at; drives the world time
  // included in each tick's timeSync broadcast.
  world_time_epoch_ms: number;
  broadcaster: IGameTickStateBroadcaster;
  hooks?: IGameTickHooks;
  setupListeners: (listeners: ISetupGameLoopEventListeners) => void;
  logger: ILogger;
  // Invoked once the loop has actually stopped scheduling ticks after
  // stop(), with the state it stopped on.
  onStopped?: (state: ILorahworldServerGameState) => void;
  // Times every tick (a world worker's TickProfiler); absent = unprofiled.
  profiler?: IGameLoopProfiler;
  // Spare tick time to spend generating the chunks just beyond players'
  // pushed squares; defaults to DEFAULT_CHUNK_PRELOAD_BUDGET_MS, 0 = off.
  chunkPreloadBudgetMs?: number;
  // Tick time to spend answering clients' terrain queries (the rest waits
  // for the next tick); defaults to DEFAULT_TERRAIN_QUERY_BUDGET_MS.
  terrainQueryBudgetMs?: number;
}

export class GameLoop implements IGameLoop {
  private readonly broadcaster: IGameTickStateBroadcaster;
  private readonly config: LorahworldServerConfig;
  private readonly world_id: WorldId;
  private readonly terrain_generator: string | undefined;
  // Mutable: an admin's setTime command rebases the world's clock mid-loop.
  private world_time_epoch_ms: number;
  private leaveGameQueue: string[];
  private joinGameQueue: WorldJoinRequest[];
  // Every movement input since the last tick, in arrival order: the tick
  // queues them per player and the simulation runs one per fixed physics
  // step (see GameState/simulation/player-input-queue.ts in common)
  private playerInputsStack: ClientControlsInput[];
  private terrainQueryQueue: StampedQueryTerrainRequest[];
  // Discrete actions (combat swings/casts, block edits); never dropped
  private actionInputQueue: (
    | MeleeAttackRequest
    | CastSpellRequest
    | PlaceBlockRequest
    | StartBreakingBlockRequest
    | StopBreakingBlockRequest
    | TillSoilRequest
    | PlantSeedRequest
    | HarvestBlockRequest
    | ChestTransferRequest
    | MoveInventoryItemRequest
    | DropInventoryItemRequest
    | ConsumeInventoryItemRequest
    | CraftItemRequest
    | TalkToNpcRequest
    | ShearMobRequest
    | CastFishingLineRequest
    | ReelFishingLineRequest
    | SleepInBedRequest
    | DyeItemRequest
    | ChooseDialogOptionRequest
    | EquipItemRequest
    | UnequipItemRequest
    | SelectHeldItemRequest
    | SuicideRequest
    | PlayEmoteRequest
    | StartDrawingBowRequest
    | ReleaseBowRequest
    | SpendSkillPointRequest
    | ResetSkillTreeRequest
    | SetItemAbilityRequest
    | TAdminPlayerCommand
    | TAdminWorldCommand
  )[];
  private readonly gameLoopLifecycleHooks: IGameTickHooks | undefined;
  private readonly logger: ILogger;
  private readonly onStopped:
    | ((state: ILorahworldServerGameState) => void)
    | undefined;
  private stopped: boolean = false;
  private readonly profiler: IGameLoopProfiler | undefined;
  private readonly chunkPreloadBudgetMs: number;
  private readonly terrainQueryBudgetMs: number;
  // The chunks clients asked for that ticks have not sent yet
  private readonly owedTerrain = new TerrainQueryQueue();
  // Who is in range of whom, from tick to tick (see interest/)
  private readonly broadcastInterest = new BroadcastInterest();

  public constructor({
    broadcaster,
    hooks,
    config,
    world_id,
    terrain_generator,
    world_time_epoch_ms,
    setupListeners,
    logger,
    onStopped,
    profiler,
    chunkPreloadBudgetMs,
    terrainQueryBudgetMs,
  }: IGameLoopConstructorOpts) {
    this.broadcaster = broadcaster;
    this.config = config;
    this.world_id = world_id;
    this.terrain_generator = terrain_generator ?? undefined;
    this.world_time_epoch_ms = world_time_epoch_ms;
    this.gameLoopLifecycleHooks = hooks ?? undefined;
    this.joinGameQueue = [];
    this.leaveGameQueue = [];
    this.playerInputsStack = [];
    this.terrainQueryQueue = [];
    this.actionInputQueue = [];
    this.logger = logger;
    this.onStopped = onStopped ?? undefined;
    this.profiler = profiler ?? undefined;
    this.chunkPreloadBudgetMs = chunkPreloadBudgetMs ?? DEFAULT_CHUNK_PRELOAD_BUDGET_MS;
    this.terrainQueryBudgetMs = terrainQueryBudgetMs ?? DEFAULT_TERRAIN_QUERY_BUDGET_MS;
    const listeners: ISetupGameLoopEventListeners = {
      addToJoinQueue: (joinGameRequest: WorldJoinRequest): void => {
        this.joinGameQueue.push(joinGameRequest);
        return;
      },
      setLastPlayerInputs: (input: ClientControlsInput): void => {
        this.playerInputsStack.push(input);
        return;
      },
      kickPlayer: (uid: string): void => {
        this.leaveGameQueue.push(uid);
        return;
      },
      queryTerrain: (query: StampedQueryTerrainRequest): void => {
        this.terrainQueryQueue.push(query);
        return;
      },
      meleeAttack: (attack: MeleeAttackRequest): void => {
        this.actionInputQueue.push(attack);
        return;
      },
      castSpell: (cast: CastSpellRequest): void => {
        this.actionInputQueue.push(cast);
        return;
      },
      placeBlock: (request: PlaceBlockRequest): void => {
        this.actionInputQueue.push(request);
        return;
      },
      startBreakingBlock: (request: StartBreakingBlockRequest): void => {
        this.actionInputQueue.push(request);
        return;
      },
      stopBreakingBlock: (request: StopBreakingBlockRequest): void => {
        this.actionInputQueue.push(request);
        return;
      },
      tillSoil: (request: TillSoilRequest): void => {
        this.actionInputQueue.push(request);
        return;
      },
      plantSeed: (request: PlantSeedRequest): void => {
        this.actionInputQueue.push(request);
        return;
      },
      harvestBlock: (request: HarvestBlockRequest): void => {
        this.actionInputQueue.push(request);
        return;
      },
      chestTransfer: (request: ChestTransferRequest): void => {
        this.actionInputQueue.push(request);
        return;
      },
      moveInventoryItem: (request: MoveInventoryItemRequest): void => {
        this.actionInputQueue.push(request);
        return;
      },
      dropInventoryItem: (request: DropInventoryItemRequest): void => {
        this.actionInputQueue.push(request);
        return;
      },
      consumeInventoryItem: (request: ConsumeInventoryItemRequest): void => {
        this.actionInputQueue.push(request);
        return;
      },
      craftItem: (request: CraftItemRequest): void => {
        this.actionInputQueue.push(request);
        return;
      },
      talkToNpc: (request: TalkToNpcRequest): void => {
        this.actionInputQueue.push(request);
        return;
      },
      shearMob: (request: ShearMobRequest): void => {
        this.actionInputQueue.push(request);
        return;
      },
      castFishingLine: (request: CastFishingLineRequest): void => {
        this.actionInputQueue.push(request);
        return;
      },
      reelFishingLine: (request: ReelFishingLineRequest): void => {
        this.actionInputQueue.push(request);
        return;
      },
      sleepInBed: (request: SleepInBedRequest): void => {
        this.actionInputQueue.push(request);
        return;
      },
      dyeItem: (request: DyeItemRequest): void => {
        this.actionInputQueue.push(request);
        return;
      },
      chooseDialogOption: (request: ChooseDialogOptionRequest): void => {
        this.actionInputQueue.push(request);
        return;
      },
      equipItem: (request: EquipItemRequest): void => {
        this.actionInputQueue.push(request);
        return;
      },
      unequipItem: (request: UnequipItemRequest): void => {
        this.actionInputQueue.push(request);
        return;
      },
      selectHeldItem: (request: SelectHeldItemRequest): void => {
        this.actionInputQueue.push(request);
        return;
      },
      suicide: (request: SuicideRequest): void => {
        this.actionInputQueue.push(request);
        return;
      },
      playEmote: (request: PlayEmoteRequest): void => {
        this.actionInputQueue.push(request);
        return;
      },
      startDrawingBow: (request: StartDrawingBowRequest): void => {
        this.actionInputQueue.push(request);
        return;
      },
      releaseBow: (request: ReleaseBowRequest): void => {
        this.actionInputQueue.push(request);
        return;
      },
      spendSkillPoint: (request: SpendSkillPointRequest): void => {
        this.actionInputQueue.push(request);
        return;
      },
      resetSkillTree: (request: ResetSkillTreeRequest): void => {
        this.actionInputQueue.push(request);
        return;
      },
      setItemAbility: (request: SetItemAbilityRequest): void => {
        this.actionInputQueue.push(request);
        return;
      },
      adminPlayerCommand: (command: TAdminPlayerCommand): void => {
        this.actionInputQueue.push(command);
        return;
      },
    };
    setupListeners(listeners);
  }

  public start(state: ILorahworldServerGameState): void {
    this.logger.verbose(
      `Scheduling initial game tick at server tick time: '${state.server_tick}'`,
    );

    const world_id: WorldId = this.world_id;

    const gatherInputs = ((): readonly TGameTickInput[] => {
      const output: TGameTickInput[] = [];
      output.push(...this.joinGameQueue);
      this.joinGameQueue = [];
      output.push(
        ...this.leaveGameQueue.map(
          (uid: string): PlayerLeftEvent => ({
            type: "playerLeft",
            uid,
            // The authoritative tick number is assigned when the departure is
            // processed; queue entries only carry who is leaving.
            server_tick: 0,
          }),
        ),
      );
      this.leaveGameQueue = [];
      output.push(...this.playerInputsStack);
      this.playerInputsStack = [];
      output.push(...this.actionInputQueue);
      this.actionInputQueue = [];
      return output;
    }).bind(this);

    const gatherTerrainQueries = ((): readonly StampedQueryTerrainRequest[] => {
      const queries = this.terrainQueryQueue;
      this.terrainQueryQueue = [];
      return queries;
    }).bind(this);

    scheduleNextTick({
      getInputs: gatherInputs,
      getTerrainQueries: gatherTerrainQueries,
      process_tick: gameTick,
      server_config: this.config,
      state,
      world_id,
      terrain_generator: this.terrain_generator,
      // Read per tick rather than captured, so a setTime that lands mid-loop
      // takes effect on the very next tick.
      getWorldTimeEpochMs: (): number => this.world_time_epoch_ms,
      broadcaster: this.broadcaster,
      hooks: this.gameLoopLifecycleHooks,
      logger: this.logger,
      shouldStop: (): boolean => this.stopped,
      onStopped: this.onStopped,
      profiler: this.profiler,
      chunk_preload_budget_ms: this.chunkPreloadBudgetMs,
      terrain_query_queue: this.owedTerrain,
      terrain_query_budget_ms: this.terrainQueryBudgetMs,
      broadcast_interest: this.broadcastInterest,
    });
  }

  /**
   * Switch the world's weather (an admin's `setWeather`): queued as a
   * discrete action so it applies in game-loop order on the next tick.
   */
  public setWeather(weather: WeatherCondition): void {
    this.actionInputQueue.push({ type: "setWeather", weather });
  }

  /**
   * Switch the world's mob spawning setting (an admin's `setMobSpawning`):
   * queued as a discrete action so it applies in game-loop order on the
   * next tick, clearing the mobs the new setting keeps out (the monsters
   * for `peaceful`, every mob for `no-mobs`).
   */
  public setMobSpawning(mob_spawning: MobSpawningSetting): void {
    this.actionInputQueue.push({ type: "setMobSpawning", mob_spawning });
  }

  /**
   * Switch what a killed player's inventory does (an admin's
   * `setInventoryOnDeath`): queued as a discrete action so it applies in
   * game-loop order on the next tick and decides the next death.
   */
  public setInventoryOnDeath(inventory_on_death: InventoryOnDeathSetting): void {
    this.actionInputQueue.push({ type: "setInventoryOnDeath", inventory_on_death });
  }

  /**
   * Switch whether players may change the world's blocks (an admin's
   * `setBuilding`): queued as a discrete action so it applies in game-loop
   * order on the next tick and decides the next edit.
   */
  public setBuilding(building: BuildingSetting): void {
    this.actionInputQueue.push({ type: "setBuilding", building });
  }

  /**
   * Switch whether players may hurt each other in the world (an admin's
   * `setPvp`): queued as a discrete action so it applies in game-loop order
   * on the next tick and decides the next blow.
   */
  public setPvp(pvp: PvpSetting): void {
    this.actionInputQueue.push({ type: "setPvp", pvp });
  }

  /**
   * Switch whether rifts to dungeons open in the world (an admin's
   * `setDungeonPortals`): queued as a discrete action so it applies in
   * game-loop order on the next tick (disabling closes the open rifts).
   */
  public setDungeonPortals(dungeon_portals: DungeonPortalsSetting): void {
    this.actionInputQueue.push({ type: "setDungeonPortals", dungeon_portals });
  }

  /**
   * Close the rift to a dungeon world that is gone (the main thread deleted
   * it): queued as a discrete action like the admin world commands.
   */
  public closeDungeonPortal(dungeon_world_id: WorldId): void {
    this.actionInputQueue.push({ type: "closeDungeonPortal", dungeon_world_id });
  }

  /**
   * Put a player in a party, or out of one (the main thread keeps the
   * parties): queued as a discrete action like the world commands, so it
   * applies in game-loop order — after the join that brought them here.
   */
  public setPlayerParty(uid: string, party_id: string | null): void {
    this.actionInputQueue.push({ type: "setPlayerParty", uid, party_id });
  }

  /**
   * Rebase the world's clock: world time becomes real time elapsed since the
   * given epoch, from the next tick onwards. Used by the admin `setTime`
   * command, which resolves the epoch on the main thread.
   */
  public setWorldTimeEpochMs(world_time_epoch_ms: number): void {
    if (!Number.isFinite(world_time_epoch_ms)) {
      throw new RangeError("'world_time_epoch_ms' must be a finite number!");
    }
    this.world_time_epoch_ms = world_time_epoch_ms;
  }

  /**
   * Request the loop to stop. The currently scheduled tick will bail before
   * processing rather than rescheduling, and `onStopped` (if provided) fires.
   */
  public stop(): void {
    this.stopped = true;
  }
}

export default GameLoop;
