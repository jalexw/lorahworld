import type { ClientControlsInput } from "@lorahworld/common/ClientControlsInput";
import LorahworldServerGameState, {
  type ILorahworldServerGameState,
} from "./game-state";
import { ServerPlayerState } from "./ServerPlayerState";
import { verbose } from "@/utils/logger";
import printVector from "@/utils/printCoordinates";

function updatePlayerPosition(
  inputs: ClientControlsInput | null,
  position: [number, number, number],
  velocity: [number, number, number],
): [position: [number, number, number], velocity: [number, number, number]] {
  // Physics constants
  const MOVEMENT_SPEED = 5.0;
  const JUMP_FORCE = 8.0;
  const GRAVITY = -20.0;
  const GROUND_FRICTION = 0.8;
  const AIR_FRICTION = 0.95;
  const GROUND_Y = 0; // Assume ground is at Y=0
  const DELTA_TIME = 1 / 60; // Assume 60fps simulation

  let [x, y, z] = position;
  let [vx, vy, vz] = velocity;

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

  return [
    [x, y, z] as [number, number, number],
    [vx, vy, vz] as [number, number, number],
  ];
}

export default function simulate(
  state: LorahworldServerGameState,
): ILorahworldServerGameState {
  const inputs = state.latest_player_inputs;

  const updated_players: Record<string, ServerPlayerState> = {};
  const players = Object.values(state.players);
  for (const player of players) {
    const username = player.username;
    const position: [number, number, number] = player.position;
    const velocity: [number, number, number] = player.velocity;
    const lastInput: ClientControlsInput | undefined = inputs[username];

    // Update player position
    const [newPosition, newVelocity] = updatePlayerPosition(
      lastInput ?? null,
      position,
      velocity,
    );
    updated_players[username] = {
      ...player,
      position: newPosition,
      velocity: newVelocity,
    };

    if (
      position[0] !== newPosition[0] ||
      position[1] !== newPosition[1] ||
      newPosition[2] !== newPosition[2]
    ) {
      verbose(
        `Player '${player.username}' moved from ${printVector(position)} to ${printVector(newPosition)}`,
      );
    }

    continue;
  }

  return {
    ...state.state,
    players: updated_players,
  };
}
