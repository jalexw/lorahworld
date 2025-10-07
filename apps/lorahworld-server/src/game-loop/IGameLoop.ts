export interface IStartGameLoopOpts {
  initial_tick: number;
}

export interface IGameLoop {
  start(t: IStartGameLoopOpts): void;
}