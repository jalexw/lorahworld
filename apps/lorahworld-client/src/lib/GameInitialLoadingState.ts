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
  terrain: "Terrain Renderer",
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

export function isGameReady(loadingState: GameInitialLoadingState): boolean {
  return Object.values(loadingState).every((v) => !!v);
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
};
