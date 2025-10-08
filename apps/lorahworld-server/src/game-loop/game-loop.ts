import type { LorahworldServer } from "@/lorahworld-server";
import { log, warn, error, verbose } from "@/utils/logger";
import setupGameLoopEventListeners from "./setup-game-loop-event-listeners";
import { scheduleNextTick } from "./schedule-next-tick";
import gameTick from "./game-tick";
import type { ILorahworldServerGameState } from "@/game-state";
import type { JoinGameRequest } from "@lorahworld/common/JoinGameRequest";
import type { IGameLoop } from "./IGameLoop";
import type { TGameTickInput, IGameTickHooks } from "./TGameTickEvaluator";
import type { ClientControlsInput } from "@lorahworld/common/ClientControlsInput";

export class GameLoop implements IGameLoop {
  private readonly server: LorahworldServer;
  private joinGameQueue: JoinGameRequest[];
  private playerInputsStack: ClientControlsInput[];
  private gameLoopLifecycleHooks: IGameTickHooks | undefined = undefined;

  public constructor(server: LorahworldServer, hooks?: IGameTickHooks) {
    this.server = server;
    this.gameLoopLifecycleHooks = hooks ?? undefined;
    this.joinGameQueue = [];
    this.playerInputsStack = [];
  }

  public start(state: ILorahworldServerGameState): void {
    verbose(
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
      server_config: this.server.config,
      lastTickProcessingTime: 0,
      state,
      server: this.server,
      hooks: this.gameLoopLifecycleHooks,
    });
  }

  public setupEventListeners(): void {
    setupGameLoopEventListeners({
      server: this.server,
      addToJoinQueue: (joinGameRequest: JoinGameRequest): void => {
        this.joinGameQueue.push(joinGameRequest);
        return;
      },
      setLastPlayerInputs: (input: ClientControlsInput): void => {
        this.playerInputsStack.push(input);
        return;
      },
    });
  }
}

export default GameLoop;
