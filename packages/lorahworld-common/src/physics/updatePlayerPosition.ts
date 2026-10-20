import type { ClientControlsInput } from "@/ClientControlsInput";
import { getPlayerCollisionBody } from "@/player/character-metrics";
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
  SPRINT_JUMP_BOOST,
  STOP_SPEED,
  isSprintingInput,
  movementAccelerationPerStep,
  movementTargetSpeed,
  movementWishDirection,
} from "./PlayerMovementTuning";
import {
  resolveWorldCollision,
  type TWorldCollisionSource,
} from "./collision/WorldCollision";
import {
  playerCollisionBox,
  sanitizePlayerCollisionBody,
  type ICollisionBox,
  type IPlayerCollisionBody,
} from "./collision/PlayerCollisionBody";
import { bodySupportHeight } from "./collision/body-contacts";
import { stepBodyPosition } from "./collision/step-body-position";
import { resolvePlayerCrouch } from "./collision/player-crouch";
import {
  NEUTRAL_PLAYER_MOVEMENT_EFFECTS,
  type IPlayerMovementEffects,
} from "./PlayerMovementEffects";
import {
  applyWaterGravity,
  bodySubmersion,
  waterJumpMultiplier,
  waterSpeedMultiplier,
} from "./water/water-movement";

/**
 * The body a player collides as when the caller names none: the default
 * character's (the classic rig at its default height).
 */
export const DEFAULT_PLAYER_COLLISION_BODY: IPlayerCollisionBody =
  getPlayerCollisionBody(null);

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
 * for the model and its numbers). The player moves as a body — a box of
 * `body.radius` either side and `body.height` tall standing on `position`,
 * `body.crouch_height` while crouching — through `world`: its terrain and
 * solid blocks (a bare ground height sampler counts as terrain; none at all
 * is flat ground). A player crouches while holding crouch or while their
 * standing body does not fit where they are (see
 * `collision/player-crouch.ts`), and wades, sinks and jumps weakly in open
 * water (see `water/`). See `collision/` for how the body meets the world.
 *
 * `effects` are the player's status effects on their movement (haste,
 * featherfall — see `PlayerMovementEffects.ts`); water walking is applied
 * by the caller to the world itself (`stepPlayerMovement`).
 */
function updatePlayerPosition(
  inputs: ClientControlsInput | null,
  position: [number, number, number],
  velocity: [number, number, number],
  world?: TWorldCollisionSource | null,
  movementSpeedMultiplier: number = 1,
  friction: IPlayerMovementFrictionOpts = {},
  body?: IPlayerCollisionBody | null,
  effects: IPlayerMovementEffects = NEUTRAL_PLAYER_MOVEMENT_EFFECTS,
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

  const collision = resolveWorldCollision(world);
  const playerBody: IPlayerCollisionBody = sanitizePlayerCollisionBody(
    body,
    DEFAULT_PLAYER_COLLISION_BODY,
  );

  const [x, y, z] = position;
  let [vx, vy, vz] = velocity;

  // Crouched by the key, or held down by a ceiling too low to stand under;
  // either way the body is the crouched box and creeps at crouching speed
  const crouching: boolean = resolvePlayerCrouch(
    collision,
    position,
    playerBody,
    !!inputs?.crouch,
  );
  const box: ICollisionBox = playerCollisionBox(playerBody, crouching);
  if (crouching && inputs && !inputs.crouch) {
    inputs = { ...inputs, crouch: true };
  }

  const wish = movementWishDirection(inputs, resolveCameraYaw(inputs));
  const sprinting: boolean = isSprintingInput(inputs);
  // How deep in open water the body stands slows it and weakens its jump
  const submersion: number = bodySubmersion(collision, x, z, y, box.height);
  const targetSpeed: number =
    movementTargetSpeed(inputs, movementSpeedMultiplier * effects.speed_multiplier) *
    waterSpeedMultiplier(submersion);

  const groundY: number = bodySupportHeight(collision, x, z, y, box.radius);
  const onGround: boolean = y <= groundY + ON_GROUND_EPSILON;

  // Jump if on the ground; a sprint-jump also throws the player forward
  let jumped: boolean = false;
  if (inputs?.jump && onGround) {
    const strength: number = waterJumpMultiplier(submersion);
    vy = JUMP_FORCE * strength * effects.jump_multiplier;
    jumped = true;
    if (sprinting && wish.moving) {
      vx += wish.x * SPRINT_JUMP_BOOST * strength;
      vz += wish.z * SPRINT_JUMP_BOOST * strength;
    }
  }

  // Apply gravity (mostly cancelled, and dragged on, under water; eased
  // while falling under featherfall)
  const gravity: number = vy < 0 ? GRAVITY * effects.fall_gravity_multiplier : GRAVITY;
  vy = applyWaterGravity(vy, gravity, submersion, DELTA_TIME);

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

  return stepBodyPosition(
    collision,
    box,
    [x, y, z],
    [vx, vy, vz],
    DELTA_TIME,
    { on_ground: onGround, jumped },
  );
}

export {
  updatePlayerPosition,
  PHYSICS_FIXED_TIMESTEP,
  CROUCH_MOVEMENT_SPEED_MULTIPLIER,
  updatePlayerPosition as default,
};
