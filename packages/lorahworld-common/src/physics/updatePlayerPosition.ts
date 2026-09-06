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

const FLAT_WORLD_GROUND_SAMPLER: TGroundHeightSampler = () =>
  DEFAULT_GROUND_HEIGHT;

/** Tolerance when deciding whether the player is standing on the ground */
const ON_GROUND_EPSILON = 1e-3;

/**
 * Grounded players moving slower than this with no movement input held are
 * stopped dead instead of drifting on an ever-decaying friction tail. This
 * keeps the server, client prediction, and animation state agreeing on when a
 * player has actually come to rest.
 */
const STOP_SPEED = 0.5;

/**
 * How much of their usual movement force a crouching player gets. The
 * friction tail makes top speed proportional to this force, so a crouching
 * player tops out at this fraction of the standing speed — slow enough to
 * stay well inside the walk animation's speed band (the crouch clips are
 * picked from the crouch state, not the speed) and to feel like a deliberate
 * sneak rather than a jog.
 */
const CROUCH_MOVEMENT_SPEED_MULTIPLIER = 0.4;

/**
 * The friction a player's horizontal velocity is subject to this step: the
 * world's per-second coefficients (see `MovementFriction.ts`; the defaults
 * reproduce the original hardcoded feel) scaled by the player's own
 * multiplier (1 = the world's friction, 0 = frictionless, e.g. under a
 * spell). Every field is optional so callers that do not care get the
 * defaults, and non-finite or negative values are treated as the default
 * rather than poisoning the simulation.
 */
export interface IPlayerMovementFrictionOpts {
  ground_friction?: number;
  air_friction?: number;
  multiplier?: number;
}

function updatePlayerPosition(
  inputs: ClientControlsInput | null,
  position: [number, number, number],
  velocity: [number, number, number],
  sampleGroundHeight?: TGroundHeightSampler,
  movementSpeedMultiplier: number = 1,
  friction: IPlayerMovementFrictionOpts = {},
): [position: [number, number, number], velocity: [number, number, number]] {
  // Physics constants
  const BASE_MOVEMENT_SPEED = 50.0; // Increased for more responsive movement
  const JUMP_FORCE = 8.0; // Slightly higher jump
  const GRAVITY = -25.0; // Slightly stronger gravity
  const DELTA_TIME = PHYSICS_FIXED_TIMESTEP;
  // Fraction of horizontal velocity kept per step on the ground / in the air
  const frictionMultiplier: number =
    friction.multiplier ?? DEFAULT_PLAYER_FRICTION_MULTIPLIER;
  const GROUND_FRICTION: number = movementFrictionRetentionPerStep(
    sanitizeMovementFrictionCoefficient(
      friction.ground_friction,
      DEFAULT_GROUND_FRICTION,
    ),
    frictionMultiplier,
    DELTA_TIME,
  );
  const AIR_FRICTION: number = movementFrictionRetentionPerStep(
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

  // Movement inputs are relative to the camera's horizontal heading; the
  // legacy world-axis mapping (moveForward = -z) is a heading of PI. The
  // schema requires cameraYaw, but raw socket payloads reach the simulation
  // without schema validation, so a missing or non-finite value falls back
  // to PI rather than poisoning the simulation with NaN.
  const rawCameraYaw = inputs?.cameraYaw;
  const cameraYaw: number =
    rawCameraYaw !== undefined && Number.isFinite(rawCameraYaw)
      ? rawCameraYaw
      : Math.PI;
  const forwardX: number = Math.sin(cameraYaw);
  const forwardZ: number = Math.cos(cameraYaw);
  // Rightward basis vector on the ground plane (forward x up)
  const rightX: number = -forwardZ;
  const rightZ: number = forwardX;

  // The player's Speed stat scales the force they push off with (a
  // non-finite or non-positive multiplier is treated as the neutral one
  // rather than freezing or NaN-poisoning the simulation)
  const speedMultiplier: number =
    Number.isFinite(movementSpeedMultiplier) && movementSpeedMultiplier > 0
      ? movementSpeedMultiplier
      : 1;
  // Crouching players push themselves along with less force, so they both
  // accelerate more gently and top out at a slower speed
  const MOVEMENT_SPEED: number =
    (inputs?.crouch
      ? BASE_MOVEMENT_SPEED * CROUCH_MOVEMENT_SPEED_MULTIPLIER
      : BASE_MOVEMENT_SPEED) * speedMultiplier;

  // Apply movement forces based on input
  if (inputs?.moveLeft) {
    vx -= rightX * MOVEMENT_SPEED * DELTA_TIME;
    vz -= rightZ * MOVEMENT_SPEED * DELTA_TIME;
  }
  if (inputs?.moveRight) {
    vx += rightX * MOVEMENT_SPEED * DELTA_TIME;
    vz += rightZ * MOVEMENT_SPEED * DELTA_TIME;
  }
  if (inputs?.moveForward) {
    vx += forwardX * MOVEMENT_SPEED * DELTA_TIME;
    vz += forwardZ * MOVEMENT_SPEED * DELTA_TIME;
  }
  if (inputs?.moveBackward) {
    vx -= forwardX * MOVEMENT_SPEED * DELTA_TIME;
    vz -= forwardZ * MOVEMENT_SPEED * DELTA_TIME;
  }

  // Apply jump force if on ground
  const groundY = sampleGround(x, z);
  const onGround = y <= groundY + ON_GROUND_EPSILON;
  if (inputs?.jump && onGround) {
    vy = JUMP_FORCE;
  }

  // Apply gravity
  vy += GRAVITY * DELTA_TIME;

  // Apply friction
  const retainedVelocity: number = onGround ? GROUND_FRICTION : AIR_FRICTION;
  vx *= retainedVelocity;
  vz *= retainedVelocity;

  // Come to a complete stop once slow enough with no movement input held
  const hasMovementInput: boolean = !!(
    inputs?.moveLeft ||
    inputs?.moveRight ||
    inputs?.moveForward ||
    inputs?.moveBackward
  );
  if (onGround && !hasMovementInput && Math.hypot(vx, vz) < STOP_SPEED) {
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

  // Keep player above ground
  const groundBelow = sampleGround(x, z);
  if (y < groundBelow) {
    y = groundBelow;
    vy = 0; // Stop downward velocity when hitting ground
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
