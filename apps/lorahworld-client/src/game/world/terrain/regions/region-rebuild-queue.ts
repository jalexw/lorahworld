// region-rebuild-queue.ts
//
// When terrain regions are re-merged. A border crossing changes a whole
// column of regions at once — the leading edge gains a column of chunks,
// and at render distance 14 that is eight regions of sixteen chunks, each
// a few milliseconds to merge — and its chunks arrive over several
// payloads (the server's push, then the answers to the client's query).
// Merging every changed region in the commit that changed it stacked all
// of that onto one or two frames. Instead a changed region keeps drawing
// its last meshes and asks to be rebuilt; each frame rebuilds the waiting
// regions nearest the viewer first until a time budget is spent (at least
// one a frame, so the queue always drains), and a region asked again
// before its turn is rebuilt once, from its pieces as they are by then.
// Pure apart from the injected clock.

export interface IRegionRebuildRequest {
  /** Where the region's middle is (world x, z): nearer is sooner. */
  center: readonly [number, number];
  /** Merge the region's meshes and hand them to it. */
  rebuild: () => void;
}

/** Milliseconds of region merging a frame may spend once the first is done. */
export const REGION_REBUILD_BUDGET_MS = 4 as const satisfies number;

/**
 * The budget while the loading screen still covers the game view: nobody
 * sees those frames, and the loading screen waits on the merging.
 */
export const REGION_REBUILD_LOADING_BUDGET_MS = 16 as const satisfies number;

export class RegionRebuildQueue {
  private readonly waiting = new Map<string, IRegionRebuildRequest>();
  private rebuilt_count = 0;

  public constructor(private readonly now: () => number = () => performance.now()) {}

  /** Queue (or re-queue) a region's rebuild; returns the cancel for an unmounting region. */
  public request(key: string, request: IRegionRebuildRequest): () => void {
    this.waiting.set(key, request);
    return (): void => {
      if (this.waiting.get(key) === request) {
        this.waiting.delete(key);
      }
    };
  }

  public get size(): number {
    return this.waiting.size;
  }

  /** Regions rebuilt since the queue was made. */
  public get rebuilt(): number {
    return this.rebuilt_count;
  }

  /** Rebuild the nearest waiting regions within the budget; returns how many were rebuilt. */
  public process(
    viewer_x: number,
    viewer_z: number,
    budget_ms: number = REGION_REBUILD_BUDGET_MS,
  ): number {
    if (this.waiting.size === 0) {
      return 0;
    }
    const order = [...this.waiting].sort(
      ([, a], [, b]) =>
        Math.hypot(a.center[0] - viewer_x, a.center[1] - viewer_z) -
        Math.hypot(b.center[0] - viewer_x, b.center[1] - viewer_z),
    );
    const started: number = this.now();
    let rebuilt = 0;
    for (const [key, request] of order) {
      if (rebuilt > 0 && this.now() - started >= budget_ms) {
        break;
      }
      this.waiting.delete(key);
      request.rebuild();
      rebuilt++;
    }
    this.rebuilt_count += rebuilt;
    return rebuilt;
  }
}

/** The scene's queue: TerrainRegionMesh requests, TerrainRenderer's frame loop processes. */
export const terrainRegionRebuilds = new RegionRebuildQueue();

export default RegionRebuildQueue;
