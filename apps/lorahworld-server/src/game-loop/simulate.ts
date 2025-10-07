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
  const MOVEMENT_SPEED = 5.0; // Increased for more responsive movement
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

function differentPositions(
  v1: [number, number, number],
  v2: [number, number, number],
) {
  return v1[0] !== v2[0] || v1[1] !== v2[1] || v1[2] !== v2[2];
}

export default function simulate(
  state: LorahworldServerGameState,
  tick_reallife_time: number,
): ILorahworldServerGameState {
  const inputs = state.latest_player_inputs;

  const usernames: Set<string> = new Set(state.users);

  const updated_players: ServerPlayerState[] = [];
  for (const username of usernames.values()) {
    const player: ServerPlayerState | undefined = state.players[username];
    if (player && player.alive) {
      const position: [number, number, number] = player.position;
      const velocity: [number, number, number] = player.velocity;
      const lastInput: ClientControlsInput | undefined = inputs[username];

      // Update player position
      const [newPosition, newVelocity] = updatePlayerPosition(
        lastInput ?? null,
        position,
        velocity,
      );
      updated_players.push({
        ...player,
        position: newPosition,
        velocity: newVelocity,
      });

      if (differentPositions(newPosition, position)) {
        verbose(`Position changed for player '${username}'`);
      }
    } else {
      const spawn_location = state.spawn_locations[username];
      if (!spawn_location) {
        throw new Error(`No spawn location is set for user '${username}'`);
      }

      const newPlayerRef: ServerPlayerState = {
        position: spawn_location,
        alive: true,
        velocity: [0, 0, 0],
        username,
        animation: "idle",
        lastUpdate: tick_reallife_time,
      };

      verbose(
        `Created position reference at spawn location ${printVector(spawn_location)} for user '${username}'`,
      );

      // player not spawned or not alive
      updated_players.push(newPlayerRef);
    }
  }

  return {
    ...state.state,
    players: Object.fromEntries(updated_players.map((p) => [p.username, p])),
  };
}
