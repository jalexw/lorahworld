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
import type { QueryTerrainRequest } from "@lorahworld/common/Terrain";
import type {
  CastFireballRequest,
  MeleeAttackRequest,
  PlayerLeftEvent,
} from "@lorahworld/common/SocketEvents";
import type { WorldId } from "@lorahworld/common/WorldDefinition";

export interface IGameLoopConstructorOpts {
  config: LorahworldServerConfig;
  world_id: WorldId;
  // Unix timestamp (ms) the world's clock started at; drives the world time
  // included in each tick's timeSync broadcast.
  world_time_epoch_ms: number;
  broadcaster: IGameTickStateBroadcaster;
  hooks?: IGameTickHooks;
  setupListeners: (listeners: ISetupGameLoopEventListeners) => void;
  logger: ILogger;
  // Invoked once the loop has actually stopped scheduling ticks after stop().
  onStopped?: () => void;
}

export class GameLoop implements IGameLoop {
  private readonly broadcaster: IGameTickStateBroadcaster;
  private readonly config: LorahworldServerConfig;
  private readonly world_id: WorldId;
  private readonly world_time_epoch_ms: number;
  private leaveGameQueue: string[];
  private joinGameQueue: WorldJoinRequest[];
  private playerInputsStack: ClientControlsInput[];
  private terrainQueryQueue: QueryTerrainRequest[];
  // Discrete combat actions; unlike movement inputs these are never coalesced
  private combatInputQueue: (MeleeAttackRequest | CastFireballRequest)[];
  private readonly gameLoopLifecycleHooks: IGameTickHooks | undefined;
  private readonly logger: ILogger;
  private readonly onStopped: (() => void) | undefined;
  private stopped: boolean = false;

  public constructor({
    broadcaster,
    hooks,
    config,
    world_id,
    world_time_epoch_ms,
    setupListeners,
    logger,
    onStopped,
  }: IGameLoopConstructorOpts) {
    this.broadcaster = broadcaster;
    this.config = config;
    this.world_id = world_id;
    this.world_time_epoch_ms = world_time_epoch_ms;
    this.gameLoopLifecycleHooks = hooks ?? undefined;
    this.joinGameQueue = [];
    this.leaveGameQueue = [];
    this.playerInputsStack = [];
    this.terrainQueryQueue = [];
    this.combatInputQueue = [];
    this.logger = logger;
    this.onStopped = onStopped ?? undefined;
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
      queryTerrain: (query: QueryTerrainRequest): void => {
        this.terrainQueryQueue.push(query);
        return;
      },
      meleeAttack: (attack: MeleeAttackRequest): void => {
        this.combatInputQueue.push(attack);
        return;
      },
      castFireball: (cast: CastFireballRequest): void => {
        this.combatInputQueue.push(cast);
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
      output.push(...this.combatInputQueue);
      this.combatInputQueue = [];
      return output;
    }).bind(this);

    const gatherTerrainQueries = ((): readonly QueryTerrainRequest[] => {
      const queries = this.terrainQueryQueue;
      this.terrainQueryQueue = [];
      return queries;
    }).bind(this);

    scheduleNextTick({
      getInputs: gatherInputs,
      getTerrainQueries: gatherTerrainQueries,
      process_tick: gameTick,
      server_config: this.config,
      lastTickProcessingTime: 0,
      state,
      world_id,
      world_time_epoch_ms: this.world_time_epoch_ms,
      broadcaster: this.broadcaster,
      hooks: this.gameLoopLifecycleHooks,
      logger: this.logger,
      shouldStop: (): boolean => this.stopped,
      onStopped: this.onStopped,
    });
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
