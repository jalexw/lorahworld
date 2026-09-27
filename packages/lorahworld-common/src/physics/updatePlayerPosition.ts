import type { ClientControlsInput } from "@/ClientControlsInput";
import {
  DEFAULT_GROUND_HEIGHT,
  MAX_PLAYER_STEP_UP_HEIGHT,
  type TGroundHeightSampler,
} from "@/Terrain/TerrainGeometry";
import { PHYSICS_FIXED_TIMESTEP } from "./PhysicsTimestep";
import {
  DEFAULT_AIR_FRICTION,
  DEFAULT_GROUND_FRICTION,
  DEFAULT_PLAYER_FRICTION_MULTIPLIER,
  movementFrictionRetentionPerStep,
  sanitizeMovementFrictionCoefficient,
} from "./MovementFriction";
import {
  CROUCH_MOVEMENT_SPEED_MULTIPLIER,
  GRAVITY,
  JUMP_FORCE,
  MAX_STEP_DOWN_HEIGHT,
  SPRINT_JUMP_BOOST,
  STOP_SPEED,
  isSprintingInput,
  movementAccelerationPerStep,
  movementTargetSpeed,
  movementWishDirection,
} from "./PlayerMovementTuning";

const FLAT_WORLD_GROUND_SAMPLER: TGroundHeightSampler = () =>
  DEFAULT_GROUND_HEIGHT;

/** Tolerance when deciding whether the player is standing on the ground */
const ON_GROUND_EPSILON = 1e-3;

/**
 * The friction a player's horizontal velocity is subject to this step: the
 * world's per-second coefficients (see `MovementFriction.ts`) scaled by the
 * player's own multiplier (1 = the world's friction, 0 = frictionless, e.g.
 * under a spell). Every field is optional so callers that do not care get
 * the defaults, and non-finite or negative values are treated as the
 * default rather than poisoning the simulation.
 */
export interface IPlayerMovementFrictionOpts {
  ground_friction?: number;
  air_friction?: number;
  multiplier?: number;
}

/**
 * The camera heading the movement keys are relative to. The schema requires
 * cameraYaw, but raw socket payloads reach the simulation without schema
 * validation, so a missing or non-finite value falls back to the legacy
 * world-axis mapping (moveForward = -z, a heading of PI) rather than
 * poisoning the simulation with NaN.
 */
function resolveCameraYaw(inputs: ClientControlsInput | null): number {
  const rawCameraYaw = inputs?.cameraYaw;
  return rawCameraYaw !== undefined && Number.isFinite(rawCameraYaw)
    ? rawCameraYaw
    : Math.PI;
}

/**
 * Advance a player by one fixed physics step (see `PlayerMovementTuning.ts`
 * for the model and its numbers).
 */
function updatePlayerPosition(
  inputs: ClientControlsInput | null,
  position: [number, number, number],
  velocity: [number, number, number],
  sampleGroundHeight?: TGroundHeightSampler,
  movementSpeedMultiplier: number = 1,
  friction: IPlayerMovementFrictionOpts = {},
): [position: [number, number, number], velocity: [number, number, number]] {
  const DELTA_TIME = PHYSICS_FIXED_TIMESTEP;
  // Fraction of horizontal velocity kept per step on the ground / in the air
  const frictionMultiplier: number =
    friction.multiplier ?? DEFAULT_PLAYER_FRICTION_MULTIPLIER;
  const GROUND_RETENTION: number = movementFrictionRetentionPerStep(
    sanitizeMovementFrictionCoefficient(
      friction.ground_friction,
      DEFAULT_GROUND_FRICTION,
    ),
    frictionMultiplier,
    DELTA_TIME,
  );
  const AIR_RETENTION: number = movementFrictionRetentionPerStep(
    sanitizeMovementFrictionCoefficient(
      friction.air_friction,
      DEFAULT_AIR_FRICTION,
    ),
    frictionMultiplier,
    DELTA_TIME,
  );

  const sampleGround: TGroundHeightSampler =
    sampleGroundHeight ?? FLAT_WORLD_GROUND_SAMPLER;

  let [x, y, z] = position;
  let [vx, vy, vz] = velocity;

  const wish = movementWishDirection(inputs, resolveCameraYaw(inputs));
  const sprinting: boolean = isSprintingInput(inputs);
  const targetSpeed: number = movementTargetSpeed(
    inputs,
    movementSpeedMultiplier,
  );

  const groundY = sampleGround(x, z);
  const onGround = y <= groundY + ON_GROUND_EPSILON;

  // Jump if on the ground; a sprint-jump also throws the player forward
  let jumped: boolean = false;
  if (inputs?.jump && onGround) {
    vy = JUMP_FORCE;
    jumped = true;
    if (sprinting && wish.moving) {
      vx += wish.x * SPRINT_JUMP_BOOST;
      vz += wish.z * SPRINT_JUMP_BOOST;
    }
  }

  // Apply gravity
  vy += GRAVITY * DELTA_TIME;

  // Push toward the target speed along the held direction, then let the
  // footing bleed velocity away. The push is sized for the footing, so the
  // player settles at the target speed on the ground and — because the air
  // has the same target — can never build up more than that while airborne,
  // only lose the excess (a sprint-jump boost, a shove) to the air's drag.
  const retention: number = onGround ? GROUND_RETENTION : AIR_RETENTION;
  const acceleration: number = movementAccelerationPerStep(
    targetSpeed,
    retention,
  );
  vx += wish.x * acceleration;
  vz += wish.z * acceleration;
  vx *= retention;
  vz *= retention;

  // Come to a complete stop once slow enough with no movement input held
  if (onGround && !wish.moving && Math.hypot(vx, vz) < STOP_SPEED) {
    vx = 0;
    vz = 0;
  }

  // Resolve horizontal movement against the terrain. Rises steeper than
  // MAX_PLAYER_STEP_UP_HEIGHT relative to the player's current height (cliff
  // faces, tall ledges) act as walls; the player slides along the unblocked
  // axis instead. Ramps change height gradually per step, so they stay
  // walkable.
  let nextX = x + vx * DELTA_TIME;
  let nextZ = z + vz * DELTA_TIME;
  const isBlocked = (atX: number, atZ: number): boolean =>
    sampleGround(atX, atZ) - y > MAX_PLAYER_STEP_UP_HEIGHT;
  if (isBlocked(nextX, nextZ)) {
    if (!isBlocked(nextX, z)) {
      nextZ = z; // slide along the x axis
      vz = 0;
    } else if (!isBlocked(x, nextZ)) {
      nextX = x; // slide along the z axis
      vx = 0;
    } else {
      nextX = x;
      nextZ = z;
      vx = 0;
      vz = 0;
    }
  }
  x = nextX;
  z = nextZ;

  // Update vertical position based on velocity
  y += vy * DELTA_TIME;

  const groundBelow = sampleGround(x, z);
  if (y < groundBelow) {
    // Keep player above ground
    y = groundBelow;
    vy = 0; // Stop downward velocity when hitting ground
  } else if (
    onGround &&
    !jumped &&
    vy <= 0 &&
    y - groundBelow <= MAX_STEP_DOWN_HEIGHT
  ) {
    // Walking down a slope or a small step: stay planted on the ground
    // instead of skipping off it
    y = groundBelow;
    vy = 0;
  }

  return [
    [x, y, z] as [number, number, number],
    [vx, vy, vz] as [number, number, number],
  ];
}

export {
  updatePlayerPosition,
  PHYSICS_FIXED_TIMESTEP,
  CROUCH_MOVEMENT_SPEED_MULTIPLIER,
  updatePlayerPosition as default,
};
