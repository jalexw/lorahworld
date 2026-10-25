export { PhysicsEngine } from "./PhysicsEngine";

export {
  updatePlayerPosition,
  PHYSICS_FIXED_TIMESTEP,
  CROUCH_MOVEMENT_SPEED_MULTIPLIER,
  DEFAULT_PLAYER_COLLISION_BODY,
  type IPlayerMovementFrictionOpts,
} from "./updatePlayerPosition";

export * from "./collision";
export {
  NEUTRAL_PLAYER_MOVEMENT_EFFECTS,
  sanitizePlayerMovementEffects,
  arePlayerMovementEffectsEqual,
  type IPlayerMovementEffects,
} from "./PlayerMovementEffects";
export * from "./water";
export * from "./flight";
export {
  playerMovementModes,
  DEFAULT_PLAYER_MOVEMENT_MODE,
  isPlayerMovementMode,
  sanitizePlayerMovementMode,
  type TPlayerMovementMode,
} from "./PlayerMovementMode";

export {
  WALK_SPEED,
  SPRINT_SPEED_MULTIPLIER,
  SPRINT_JUMP_BOOST,
  JUMP_FORCE,
  GRAVITY,
  STOP_SPEED,
  MAX_STEP_DOWN_HEIGHT,
  MAX_CONTROL_RETENTION,
  isSprintingInput,
  movementTargetSpeed,
  movementWishDirection,
  movementAccelerationPerStep,
  type IMovementWishDirection,
} from "./PlayerMovementTuning";

export {
  SPRINT_STAMINA_BASE_MAX,
  SPRINT_STAMINA_DRAIN_PER_SECOND,
  SPRINT_STAMINA_REFILL_SECONDS,
  SPRINT_STAMINA_RECOVERY_FRACTION,
  sanitizeMaxSprintStamina,
  fullSprintStamina,
  resolveSprintStamina,
  stepSprintStamina,
  type ISprintStamina,
  type ISprintStaminaStep,
} from "./SprintStamina";

export {
  stepPlayerMovement,
  sprintGatedInput,
  crouchGatedInput,
  type IPlayerMovementStepState,
  type IPlayerMovementStepOpts,
  type IPlayerMovementStepResult,
} from "./stepPlayerMovement";

export {
  DEFAULT_GROUND_FRICTION,
  DEFAULT_AIR_FRICTION,
  DEFAULT_MOVEMENT_FRICTION,
  DEFAULT_PLAYER_FRICTION_MULTIPLIER,
  MAX_MOVEMENT_FRICTION,
  createMovementFrictionCoefficientSchema,
  createPlayerFrictionMultiplierSchema,
  isValidMovementFrictionCoefficient,
  movementFrictionRetentionPerStep,
  sanitizeMovementFrictionCoefficient,
  type IMovementFriction,
} from "./MovementFriction";

export {
  TELEPORT_CORRECTION_DISTANCE,
  CORRECTION_RETENTION_PER_STEP,
  interpolatePosition,
  smoothedCorrectionAfterReconcile,
  type TVector3,
} from "./PredictionSmoothing";

export type { IPhysicsEngine } from './IPhysicsEngine';
