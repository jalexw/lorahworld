// world-view-readiness.ts
//
// When the loading screen may lift off the game view. The view mounts under
// the loading screen as soon as the world has loaded (`isWorldLoaded`), but
// mounting it is not drawing the world: the terrain is merged a few regions
// a frame (`world/terrain/regions/region-rebuild-queue.ts`) while the voxel
// blocks are written in the very commit that mounts them — lifting the
// loading screen then showed blocks floating over no ground for a moment —
// and the shader warm-up (`shaders/ShaderWarmup.tsx`) spends its first
// seconds compiling, a hitch a frame. The view is drawn once every terrain
// region it has asked for is merged (at least one: the world's terrain came
// before the view mounted) and the warm-up is done, and has stayed so for a
// few frames, so the last region's meshes have been committed and drawn.
// Should something never finish, the view is shown anyway after a while of
// rendering — counted in frame time, so a tab left in the background while
// loading does not use the wait up. Pure: the probe feeds it each frame.

export interface IWorldViewProgress {
  /** Terrain regions merged since the view mounted. */
  regions_built: number;
  /** Terrain regions waiting to be merged. */
  regions_waiting: number;
  /** Whether the shader warm-up has finished. */
  shaders_warmed: boolean;
}

/** Frames the view must have stayed drawn before it is shown. */
export const WORLD_VIEW_SETTLE_FRAMES = 3 as const satisfies number;

/** Rendering time after which the view is shown, drawn or not. */
export const WORLD_VIEW_TIMEOUT_MS = 15_000 as const satisfies number;

/** The most one frame counts toward the timeout (a long frame, or a hidden tab's gap). */
export const WORLD_VIEW_MAX_FRAME_MS = 250 as const satisfies number;

export function isWorldViewDrawn(progress: IWorldViewProgress): boolean {
  return progress.regions_built > 0 && progress.regions_waiting === 0 && progress.shaders_warmed;
}

/** Tracks one mounted view's frames until it may be shown. */
export class WorldViewReadiness {
  private drawn_frames = 0;
  private rendered_ms = 0;

  /** Called once a frame; true once the view may be shown. */
  public frame(progress: IWorldViewProgress, delta_ms: number): boolean {
    this.rendered_ms += Math.min(Math.max(delta_ms, 0), WORLD_VIEW_MAX_FRAME_MS);
    // New work (a later chunk payload's regions) starts the count again
    this.drawn_frames = isWorldViewDrawn(progress) ? this.drawn_frames + 1 : 0;
    return this.drawn_frames >= WORLD_VIEW_SETTLE_FRAMES || this.rendered_ms >= WORLD_VIEW_TIMEOUT_MS;
  }
}

export default WorldViewReadiness;
