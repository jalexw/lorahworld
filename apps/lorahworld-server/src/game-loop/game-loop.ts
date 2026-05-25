import { scheduleNextTick } from "./schedule-next-tick";
import gameTick from "./game-tick";
import type { ILorahworldServerGameState } from "@lorahworld/common/GameState";
import type { JoinGameRequest } from "@lorahworld/common/JoinGameRequest";
import type { IGameLoop } from "./IGameLoop";
import type { TGameTickInput, IGameTickHooks } from "./TGameTickEvaluator";
import type { ClientControlsInput } from "@lorahworld/common/ClientControlsInput";
import type { IGameTickStateBroadcaster } from "./IGameTickStateBroadcaster";
import type { LorahworldServerConfig } from "@lorahworld/common/LorahworldServerConfig";
import type { ISetupGameLoopEventListeners } from "./ISetupGameLoopEventListeners";
import type { ILogger } from "@lorahworld/common/ILogger";

export interface IGameLoopConstructorOpts {
  config: LorahworldServerConfig;
  broadcaster: IGameTickStateBroadcaster;
  hooks?: IGameTickHooks;
  setupListeners: (listeners: ISetupGameLoopEventListeners) => void;
  logger: ILogger;
}

export class GameLoop implements IGameLoop {
  private readonly broadcaster: IGameTickStateBroadcaster;
  private readonly config: LorahworldServerConfig;
  private leaveGameQueue: string[];
  private joinGameQueue: JoinGameRequest[];
  private playerInputsStack: ClientControlsInput[];
  private readonly gameLoopLifecycleHooks: IGameTickHooks | undefined;
  private readonly logger: ILogger;

  public constructor({
    broadcaster,
    hooks,
    config,
    setupListeners,
    logger
  }: IGameLoopConstructorOpts) {
    this.broadcaster = broadcaster;
    this.config = config;
    this.gameLoopLifecycleHooks = hooks ?? undefined;
    this.joinGameQueue = [];
    this.leaveGameQueue = [];
    this.playerInputsStack = [];
    this.logger = logger;
    const listeners: ISetupGameLoopEventListeners = {
      addToJoinQueue: (joinGameRequest: JoinGameRequest): void => {
        this.joinGameQueue.push(joinGameRequest);
        return;
      },
      setLastPlayerInputs: (input: ClientControlsInput): void => {
        this.playerInputsStack.push(input);
        return;
      },
      kickPlayer: (username: string): void => {
        this.leaveGameQueue.push(username);
        return;
      },
    };
    setupListeners(listeners);
  }

  public start(state: ILorahworldServerGameState): void {
    this.logger.verbose(
      `Scheduling initial game tick at server time: '${state.server_time}'`,
    );

    const gatherInputs = ((): readonly TGameTickInput[] => {
      const output: TGameTickInput[] = [];
      output.push(...this.joinGameQueue);
      this.joinGameQueue = [];
      output.push(...this.playerInputsStack);
      this.playerInputsStack = [];
      return output;
    }).bind(this);

    scheduleNextTick({
      getInputs: gatherInputs,
      process_tick: gameTick,
      server_config: this.config,
      lastTickProcessingTime: 0,
      state,
      broadcaster: this.broadcaster,
      hooks: this.gameLoopLifecycleHooks,
      logger: this.logger
    });
  }
}

export default GameLoop;
