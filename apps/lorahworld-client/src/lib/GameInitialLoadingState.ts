const loadingStateKeys = [
  "connectionSettings",
  "connection",
  "appearance",
  "characterAnimations",
  "physics",
  "spawn",
  "characterController",
  "timeSync",
  "join",
  "terrain",
  "worldView",
] as const satisfies readonly string[];

export type GameInitialLoadingStateKey = (typeof loadingStateKeys)[number];

export type GameInitialLoadingState = Record<
  GameInitialLoadingStateKey,
  boolean
>;

export const gameInitialLoadingItemLabels = {
  connectionSettings: "Connection Settings",
  connection: "Server Connection Manager",
  appearance: "Character Appearance",
  characterAnimations: "Character Animations",
  physics: "Physics Engine",
  spawn: "Spawn Position",
  characterController: "Character Controller",
  timeSync: "Server Time Synchronization",
  join: "Join Game Server",
  terrain: "Spawn Terrain",
  worldView: "Rendering World",
} as const satisfies Record<GameInitialLoadingStateKey, string>;

function isValidLoadingStateKey(
  val: unknown,
): val is GameInitialLoadingStateKey {
  if (typeof val === "string") {
    if (
      (
        loadingStateKeys satisfies readonly string[] as readonly string[]
      ).includes(val)
    ) {
      return true;
    }
  }
  return false;
}

export function iterateLoadingStates<MapType extends any = void>(
  loadingState: GameInitialLoadingState,
  forEach: ([key, state]: [
    key: GameInitialLoadingStateKey,
    state: boolean,
  ]) => MapType,
): readonly MapType[] {
  return Object.entries(loadingState).map(([key, value]): MapType => {
    if (!isValidLoadingStateKey(key)) {
      throw new TypeError("Invalid key for loading state tracking object!");
    }
    return forEach([key, value]);
  }) satisfies readonly MapType[];
}

/** Whether everything has loaded and the world is on screen. */
export function isGameReady(loadingState: GameInitialLoadingState): boolean {
  return Object.values(loadingState).every((v) => !!v);
}

/**
 * Whether the world has loaded far enough for the game view to mount: every
 * item but `worldView`, which the mounted view sets itself once it has drawn
 * the world (`game/world-view/`) — until then the loading screen stays over
 * it.
 */
export function isWorldLoaded(loadingState: GameInitialLoadingState): boolean {
  return isGameReady({ ...loadingState, worldView: true });
}

export interface GameLoadingProgress {
  /** Items that have finished loading. */
  completed: number;
  total: number;
  /** completed / total, in [0, 1] — what the loading screen's bar fills to. */
  fraction: number;
}

export function gameLoadingProgress(
  loadingState: GameInitialLoadingState,
): GameLoadingProgress {
  const flags: boolean[] = Object.values(loadingState);
  const completed: number = flags.filter((loaded: boolean) => loaded).length;
  const total: number = flags.length;
  return { completed, total, fraction: total === 0 ? 1 : completed / total };
}

export const DefaultInitialGameLoadingState: GameInitialLoadingState = {
  connectionSettings: false,
  connection: false,
  join: false,
  appearance: false,
  characterAnimations: false,
  physics: false,
  spawn: false,
  characterController: false,
  timeSync: false,
  terrain: false,
  worldView: false,
};

/**
 * Whether the game logic — and everything it wraps: the scene, the HUD — may
 * render: the connection is up, the character controller has reported ready
 * *and* the controlled player instance actually exists. The flags alone are
 * not enough: they live in the /game layout, so when a world rejoin remounts
 * the play page the fresh page renders once with the old page's flags still
 * set, before its own controller has been created.
 */
export function canRenderGameLogic(
  loadingState: GameInitialLoadingState,
  hasControlledPlayer: boolean,
): boolean {
  return (
    loadingState.connection &&
    loadingState.characterController &&
    hasControlledPlayer
  );
}

/**
 * The flags that describe the joined world rather than this client, cleared
 * when the server announces a new world session (`worldJoined`): a spawn or
 * chunk payload still in flight from the world being left may have set them
 * while the play page was remounting, which would let the loading screen
 * through (and skip the spawn chunk query) before the new world has sent
 * either. `join` is left alone — clearing it would send a second join.
 * Returns `state` itself when nothing needs resetting, so dispatching it is
 * free. The world view goes with them: it showed the world being left.
 */
export function resetWorldSessionLoadingFlags(
  state: GameInitialLoadingState,
): GameInitialLoadingState {
  if (!state.spawn && !state.terrain && !state.worldView) {
    return state;
  }
  return { ...state, spawn: false, terrain: false, worldView: false };
}
