// bird-world.ts
//
// All the birds of the world round the camera, frame by frame: the flocks
// in the sky (`flocks/`), the birds come down to hop and peck near players
// (`perched/`) and the bats of the night and the caves (`bats/`), each
// bird's pose handed to one sink. A world swap or a jump of the world's
// clock (an admin's `/time`) starts everything afresh; nothing is drawn
// while the frame says so (under water, before the clock is known). The
// stores, the terrain and the players are injected, so it is testable
// without a scene; it allocates nothing per frame.

import type { IBirdConditions } from "./bird-conditions";
import type { IBirdTerrainSamplers } from "./bird-ground";
import { createBirdPose, type TBirdPoseSink } from "./bird-pose";
import { createFlockTracker, type IFlockTrackerInput, type TNestFinder } from "./flocks/flock-tracker";
import { flockBirdPose } from "./flocks/flock-pose";
import { createPerchTracker, type IBirdScarer, type IPerchTrackerInput } from "./perched/perch-tracker";
import type { TBlockTypeAt } from "./perched/perch-groups";
import { createBatTracker, type IBatTrackerInput } from "./bats/bat-tracker";

/** A jump of the world's clock further than this (either way) starts the birds afresh. */
export const BIRD_CLOCK_JUMP_SECONDS = 20 as const satisfies number;
/** The longest frame the birds step through in one go. */
export const MAX_BIRD_FRAME_SECONDS = 0.25 as const satisfies number;

export interface IBirdWorldInput {
  readonly world: string | null;
  readonly world_seed: number;
  /** The world's clock, in seconds. */
  readonly now_s: number;
  readonly camera_x: number;
  readonly camera_z: number;
  readonly view_distance: number;
  readonly conditions: IBirdConditions;
  readonly samplers: IBirdTerrainSamplers;
  readonly blockAt: TBlockTypeAt;
  /** Whether the loaded blocks changed since the last frame. */
  readonly blocks_changed: boolean;
  readonly findNest: TNestFinder;
  /** The players in this world, who scare the birds that came down. */
  readonly scarers: readonly IBirdScarer[];
}

export interface IBirdWorld {
  update(input: IBirdWorldInput, sink: TBirdPoseSink): void;
  reset(): void;
}

type Mutable<T> = { -readonly [K in keyof T]: T[K] };

export function createBirdWorld(): IBirdWorld {
  const flocks = createFlockTracker();
  const perches = createPerchTracker();
  const bats = createBatTracker();
  const pose = createBirdPose();
  let last_world: string | null | undefined = undefined;
  let last_now = 0;
  // The trackers' inputs, filled in place each frame
  const flock_input = {} as Mutable<IFlockTrackerInput>;
  const perch_input = {} as Mutable<IPerchTrackerInput>;
  const bat_input = {} as Mutable<IBatTrackerInput>;

  const reset = (): void => {
    flocks.reset();
    perches.reset();
    bats.reset();
  };

  return {
    update(input, sink) {
      const { now_s } = input;
      let dt: number = now_s - last_now;
      if (input.world !== last_world || dt < -1 || dt > BIRD_CLOCK_JUMP_SECONDS) {
        reset();
        last_world = input.world;
        dt = 0;
      }
      dt = Math.min(MAX_BIRD_FRAME_SECONDS, Math.max(0, dt));
      last_now = now_s;
      if (input.conditions.hidden || input.world === null) {
        return;
      }
      flock_input.world_seed = input.world_seed;
      flock_input.now_s = now_s;
      flock_input.dt = dt;
      flock_input.camera_x = input.camera_x;
      flock_input.camera_z = input.camera_z;
      flock_input.view_distance = input.view_distance;
      flock_input.conditions = input.conditions;
      flock_input.samplers = input.samplers;
      flock_input.findNest = input.findNest;
      for (const flock of flocks.update(flock_input)) {
        for (let i = 0; i < flock.birds.length; i++) {
          if (flockBirdPose(flock, i, now_s, pose)) {
            sink(flock.kind.id, pose);
          }
        }
      }
      perch_input.world_seed = input.world_seed;
      perch_input.now_s = now_s;
      perch_input.camera_x = input.camera_x;
      perch_input.camera_z = input.camera_z;
      perch_input.conditions = input.conditions;
      perch_input.samplers = input.samplers;
      perch_input.blockAt = input.blockAt;
      perch_input.blocks_changed = input.blocks_changed;
      perch_input.scarers = input.scarers;
      perches.update(perch_input, sink);
      bat_input.world_seed = input.world_seed;
      bat_input.now_s = now_s;
      bat_input.dt = dt;
      bat_input.camera_x = input.camera_x;
      bat_input.camera_z = input.camera_z;
      bat_input.conditions = input.conditions;
      bat_input.samplers = input.samplers;
      bats.update(bat_input, sink);
    },
    reset,
  };
}
