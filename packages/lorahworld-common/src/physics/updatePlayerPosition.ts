import type { ClientControlsInput } from "@/ClientControlsInput";
import { getPlayerCollisionBody } from "@/player/character-metrics";
import { PHYSICS_FIXED_TIMESTEP } from "./PhysicsTimestep";
import { movementFrictionRetentionPerStep } from "./MovementFriction";
import {
  resolvePlayerFrictionRetention,
  type IPlayerFrictionRetention,
  type IPlayerMovementFrictionOpts,
} from "./player-friction-retention";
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
import {
  SWIM_CLIMB_SPEED,
  SWIM_FRICTION,
  SWIM_SPEED_MULTIPLIER,
  isClimbingOutOfWater,
  resolveSwimState,
  swimVerticalIntent,
  swimVerticalVelocity,
  type ISwimState,
} from "./water/swimming";

/**
 * The body a player collides as when the caller names none: the default
 * character's (the classic rig at its default height).
 */
export const DEFAULT_PLAYER_COLLISION_BODY: IPlayerCollisionBody =
  getPlayerCollisionBody(null);

/** Tolerance when deciding whether the player is standing on the ground */
const ON_GROUND_EPSILON = 1e-3;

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
 * `collision/player-crouch.ts`), wades and jumps weakly in shallow open
 * water, and swims in water too deep to stand in — floating at the surface,
 * diving on crouch, kicking up on jump, hauling out onto a low bank (see
 * `water/`). See `collision/` for how the body meets the world.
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
  const retentions: IPlayerFrictionRetention = resolvePlayerFrictionRetention(
    friction,
    DELTA_TIME,
  );

  const collision = resolveWorldCollision(world);
  const playerBody: IPlayerCollisionBody = sanitizePlayerCollisionBody(
    body,
    DEFAULT_PLAYER_COLLISION_BODY,
  );

  const [x, y, z] = position;
  let [vx, vy, vz] = velocity;

  // Swimming in water too deep to stand in (measured as the standing body:
  // a swimmer's crouch key dives, it never crouches)
  const swim: ISwimState = resolveSwimState(
    collision,
    x,
    z,
    y,
    playerCollisionBox(playerBody, false),
  );

  // Crouched by the key, or held down by a ceiling too low to stand under;
  // either way the body is the crouched box and creeps at crouching speed
  const crouching: boolean = resolvePlayerCrouch(
    collision,
    position,
    playerBody,
    !swim.swimming && !!inputs?.crouch,
  );
  const box: ICollisionBox = playerCollisionBox(playerBody, crouching);
  if (crouching && inputs && !inputs.crouch) {
    inputs = { ...inputs, crouch: true };
  }

  const wish = movementWishDirection(inputs, resolveCameraYaw(inputs));
  const sprinting: boolean = isSprintingInput(inputs);
  const speedMultiplier: number = movementSpeedMultiplier * effects.speed_multiplier;
  // How deep in open water the body stands slows it and weakens its jump;
  // a swimmer swims at its own pace (diving along it, not creeping)
  const submersion: number = bodySubmersion(collision, x, z, y, box.height);
  const targetSpeed: number = swim.swimming
    ? movementTargetSpeed(inputs && { ...inputs, crouch: false }, speedMultiplier) *
      SWIM_SPEED_MULTIPLIER
    : movementTargetSpeed(inputs, speedMultiplier) * waterSpeedMultiplier(submersion);

  const groundY: number = bodySupportHeight(collision, x, z, y, box.radius);
  const onGround: boolean = y <= groundY + ON_GROUND_EPSILON;

  // Jump if on the ground; a sprint-jump also throws the player forward. A
  // swimmer kicks up instead (below)
  let jumped: boolean = false;
  if (inputs?.jump && onGround && !swim.swimming) {
    const strength: number = waterJumpMultiplier(submersion);
    vy = JUMP_FORCE * strength * effects.jump_multiplier;
    jumped = true;
    if (sprinting && wish.moving) {
      vx += wish.x * SPRINT_JUMP_BOOST * strength;
      vz += wish.z * SPRINT_JUMP_BOOST * strength;
    }
  }

  if (swim.swimming) {
    // The water holds a swimmer up: it floats, rises or dives as it kicks
    vy = swimVerticalVelocity(vy, y, swim, box.height, swimVerticalIntent(inputs));
  } else {
    // Apply gravity (mostly cancelled, and dragged on, under water; eased
    // while falling under featherfall)
    const gravity: number = vy < 0 ? GRAVITY * effects.fall_gravity_multiplier : GRAVITY;
    vy = applyWaterGravity(vy, gravity, submersion, DELTA_TIME);
  }
  // Pushing into a low bank from the water with jump held hauls the body
  // up onto it
  if (
    inputs?.jump &&
    wish.moving &&
    isClimbingOutOfWater(collision, x, z, y, box, swim.level, wish.x, wish.z)
  ) {
    vy = Math.max(vy, SWIM_CLIMB_SPEED);
  }

  // Push toward the target speed along the held direction, then let the
  // footing bleed velocity away. The push is sized for the footing, so the
  // player settles at the target speed on the ground and — because the air
  // has the same target — can never build up more than that while airborne,
  // only lose the excess (a sprint-jump boost, a shove) to the air's drag.
  // The water drags on a swimmer the same way.
  const retention: number = swim.swimming
    ? movementFrictionRetentionPerStep(SWIM_FRICTION, retentions.multiplier, DELTA_TIME)
    : onGround
      ? retentions.ground
      : retentions.air;
  const acceleration: number = movementAccelerationPerStep(
    targetSpeed,
    retention,
  );
  vx += wish.x * acceleration;
  vz += wish.z * acceleration;
  vx *= retention;
  vz *= retention;

  // Come to a complete stop once slow enough with no movement input held
  if ((onGround || swim.swimming) && !wish.moving && Math.hypot(vx, vz) < STOP_SPEED) {
    vx = 0;
    vz = 0;
  }

  return stepBodyPosition(
    collision,
    box,
    [x, y, z],
    [vx, vy, vz],
    DELTA_TIME,
    // A swimmer is never planted on the bottom: the water lifts it off
    { on_ground: onGround && !swim.swimming, jumped },
  );
}

export type { IPlayerMovementFrictionOpts };
export {
  updatePlayerPosition,
  PHYSICS_FIXED_TIMESTEP,
  CROUCH_MOVEMENT_SPEED_MULTIPLIER,
  updatePlayerPosition as default,
};
