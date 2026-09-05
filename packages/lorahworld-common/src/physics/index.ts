export { PhysicsEngine } from "./PhysicsEngine";

export {
  updatePlayerPosition,
  PHYSICS_FIXED_TIMESTEP,
  CROUCH_MOVEMENT_SPEED_MULTIPLIER,
  type IPlayerMovementFrictionOpts,
} from "./updatePlayerPosition";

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

export type { IPhysicsEngine } from './IPhysicsEngine';
