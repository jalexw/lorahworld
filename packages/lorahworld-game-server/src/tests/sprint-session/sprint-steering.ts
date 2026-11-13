// sprint-steering.ts
//
// How the sprint session's bot steers: hold sprint and forward along a
// heading, as a player crossing the world does, and when it stops making
// way (a tree trunk, a boulder, a ledge, the bottom of a lake) hop, and if
// a hop does not free it, turn a little. Decided from the distance covered
// over the last half second, so it is deterministic for a given world and
// start. Pure.

/** Ticks of progress the bot looks back over (half a second at 40 Hz). */
export const STEERING_WINDOW_TICKS = 20 as const satisfies number;
/** Under this many world units over the window, the bot is stuck. */
export const STEERING_STUCK_DISTANCE = 1 as const satisfies number;
/** Radians the heading turns by when a hop did not free the bot. */
export const STEERING_TURN = Math.PI / 3;

export interface ISprintSteering {
  /** The camera yaw to hold (forward = (sin yaw, cos yaw) in x, z). */
  yaw: number;
  jump: boolean;
}

/** The yaw that walks "forward" along a heading angle in the x-z plane (0 = +x, east). */
export function yawForHeading(heading: number): number {
  return Math.PI / 2 - heading;
}

export class SprintSteering {
  private heading: number;
  private readonly trail: [number, number][] = [];
  private hopped = false;

  public constructor(heading: number) {
    this.heading = heading;
  }

  /** What to hold this tick, given where the player stands now. */
  public next(position: readonly [number, number, number]): ISprintSteering {
    this.trail.push([position[0], position[2]]);
    if (this.trail.length <= STEERING_WINDOW_TICKS) {
      return { yaw: yawForHeading(this.heading), jump: false };
    }
    const [x0, z0] = this.trail.shift()!;
    const progress: number = Math.hypot(position[0] - x0, position[2] - z0);
    let jump = false;
    if (progress < STEERING_STUCK_DISTANCE) {
      if (this.hopped) {
        this.heading += STEERING_TURN;
        this.hopped = false;
      } else {
        jump = true;
        this.hopped = true;
      }
      // Judge the new attempt on its own
      this.trail.length = 0;
    } else {
      this.hopped = false;
    }
    return { yaw: yawForHeading(this.heading), jump };
  }
}

export default SprintSteering;
