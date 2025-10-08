import { verbose } from "@/utils/logger";
import printVector from "@/utils/printCoordinates";
import { ClientControlsInput } from "@lorahworld/common/ClientControlsInput";

export default function updatePlayerPosition(
  inputs: ClientControlsInput | null,
  position: [number, number, number],
  velocity: [number, number, number],
): [position: [number, number, number], velocity: [number, number, number]] {
  // Physics constants
  const MOVEMENT_SPEED = 15.0; // Increased for more responsive movement
  const JUMP_FORCE = 8.0; // Slightly higher jump
  const GRAVITY = -25.0; // Slightly stronger gravity
  const GROUND_FRICTION = 0.9; // Less aggressive friction
  const AIR_FRICTION = 0.98; // Much less air resistance
  const GROUND_Y = 0; // Assume ground is at Y=0
  const DELTA_TIME = 1 / 60; // Assume 60fps simulation

  let [x, y, z] = position;
  let [vx, vy, vz] = velocity;

  const initialPosition: [number, number, number] = [x, y, z];
  const initialVelocity: [number, number, number] = [vx, vy, vz];

  // Apply movement forces based on input
  if (inputs?.moveLeft) {
    vx -= MOVEMENT_SPEED * DELTA_TIME;
  }
  if (inputs?.moveRight) {
    vx += MOVEMENT_SPEED * DELTA_TIME;
  }
  if (inputs?.moveForward) {
    vz -= MOVEMENT_SPEED * DELTA_TIME;
  }
  if (inputs?.moveBackward) {
    vz += MOVEMENT_SPEED * DELTA_TIME;
  }

  // Apply jump force if on ground
  const onGround = y <= GROUND_Y;
  if (inputs?.jump && onGround) {
    vy = JUMP_FORCE;
  }

  // Apply gravity
  vy += GRAVITY * DELTA_TIME;

  // Apply friction
  const friction = onGround ? GROUND_FRICTION : AIR_FRICTION;
  vx *= friction;
  vz *= friction;

  // Update position based on velocity
  x += vx * DELTA_TIME;
  y += vy * DELTA_TIME;
  z += vz * DELTA_TIME;

  // Keep player above ground
  if (y < GROUND_Y) {
    y = GROUND_Y;
    vy = 0; // Stop downward velocity when hitting ground
  }

  const hasPositionChanged =
    x !== initialPosition[0] ||
    y !== initialPosition[1] ||
    z !== initialPosition[2];
  const hasVelocityChanged =
    vx !== initialVelocity[0] ||
    vy !== initialVelocity[1] ||
    vz !== initialVelocity[2];

  if (hasPositionChanged || hasVelocityChanged) {
    verbose(
      `Position changed: ${hasPositionChanged}, Velocity changed: ${hasVelocityChanged}`,
    );
    verbose(
      `Old pos: ${printVector(initialPosition)}, New pos: ${printVector([x, y, z])}`,
    );
    verbose(
      `Old vel: ${printVector(initialVelocity)}, New vel: ${printVector([vx, vy, vz])}`,
    );
  }

  return [
    [x, y, z] as [number, number, number],
    [vx, vy, vz] as [number, number, number],
  ];
}