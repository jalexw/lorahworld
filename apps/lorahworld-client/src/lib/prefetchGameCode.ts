// prefetchGameCode.ts
//
// Fetch the game's own code — the three.js scene (`@/game`, which the play
// page imports lazily) and the client prediction's physics — while the
// player is still in the lobby, the welcome flow or the characters page,
// so joining starts the world's loading screen with it already downloaded
// and compiled. Once per page load: the module cache keeps it, and a
// failed fetch (offline for a moment) is simply tried again on the next
// call. Runs at an idle moment (`GameCodePrefetcher`).

export type GameCodeLoader = () => Promise<unknown>;

const GAME_CODE: readonly GameCodeLoader[] = [
  () => import("@/game"),
  () => import("@lorahworld/common/physics"),
];

let prefetched: Promise<void> | null = null;

/** Start fetching the game's code (a no-op once it has been fetched or is on its way). */
export function prefetchGameCode(loaders: readonly GameCodeLoader[] = GAME_CODE): Promise<void> {
  if (!prefetched) {
    prefetched = Promise.all(loaders.map((load) => load())).then(
      (): void => undefined,
      (): void => {
        prefetched = null;
      },
    );
  }
  return prefetched;
}

/** Forget an earlier prefetch (tests). */
export function resetGameCodePrefetch(): void {
  prefetched = null;
}
