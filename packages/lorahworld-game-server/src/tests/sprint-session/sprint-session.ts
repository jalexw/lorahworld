// sprint-session.ts
//
// One player sprinting through a generated world against the real game
// tick, with a client beside it the way a real client plays: it sends one
// sprint input per fixed physics step (40 Hz ticks of one or two steps),
// predicts each step at once with the shared physics, colliding only with
// the chunks the server streamed to it (`streamed-world.ts`), and
// reconciles to every movement broadcast. The steering bot
// (`sprint-steering.ts`) holds sprint and forward and hops or turns when
// stopped, so the run crosses chunk border after chunk border — through
// hills, forests and water — and drains, exhausts and recovers its stamina
// as a held Shift does. The e2e suite asserts on what it records; the
// sprint benchmark profiles it.

import gameTick from "@/game-loop/game-tick";
import type { IGameTickRunOptions } from "@/game-loop/IGameTickRunOptions";
import type { IGameTickStateBroadcaster } from "@/game-loop/IGameTickStateBroadcaster";
import type { TGameTickInput } from "@/game-loop/TGameTickEvaluator";
import createNoOpGameTickStateBroadcaster from "@/tests/NoOpGameTickStateBroadcaster";
import { heldInput, server_config } from "@/tests/test-world-harness";
import { createDefaultGameState, type ILorahworldServerGameState } from "@lorahworld/common/GameState";
import type { ILogger } from "@lorahworld/common/ILogger";
import { PhysicsEngine, PHYSICS_FIXED_TIMESTEP } from "@lorahworld/common/physics";
import { DefaultCharacterAppearance, getPlayerCollisionBody, type PlayerMovementEvent } from "@lorahworld/common/player";
import type { OnLoadTerrainEvent } from "@lorahworld/common/Terrain";
import { SprintSteering } from "./sprint-steering";
import { StreamedWorld } from "./streamed-world";
import { recordSprint, type ISprintRecord } from "./sprint-record";

export interface ISprintSessionOptions {
  world_id?: string;
  terrain_generator?: string;
  /** Where the run starts (x, z; the player spawns on the ground there). */
  start?: readonly [number, number];
  /** The heading to sprint along, radians in the x-z plane (0 = east). */
  heading?: number;
  /** Merged into every tick's options (the benchmark's queues and budgets). */
  tick_options?: Partial<Omit<IGameTickRunOptions, "broadcaster">>;
  /** What else every event goes to (the session listens in on top of it). */
  broadcaster?: IGameTickStateBroadcaster;
  /** Runs on the fresh world state before anyone joins (pre-exploring it). */
  setup?: (state: ILorahworldServerGameState) => void;
  /** Every terrain payload sent to the player, after the twin took it in. */
  onTerrainPayload?: (event: OnLoadTerrainEvent) => void;
}

export interface ISprintSession {
  uid: string;
  readonly state: ILorahworldServerGameState;
  readonly record: ISprintRecord;
  readonly streamed: StreamedWorld;
  /** Run one server tick of sprinting. */
  tick: (tick_options?: Partial<Omit<IGameTickRunOptions, "broadcaster">>) => void;
  position: () => readonly [number, number, number];
}

const silent: ILogger = { log() {}, verbose() {}, warn() {}, error: console.error };

/** Fixed physics steps the server runs on a given tick (1 or 2 at 40 Hz). */
function substepsAt(tick: number): number {
  const perTick: number = 1 / (server_config.tickrate * PHYSICS_FIXED_TIMESTEP);
  return Math.round((tick + 1) * perTick) - Math.round(tick * perTick);
}

/**
 * The default run: a world seed and heading whose first twenty seconds
 * west from the spawn town's square — down its west road between the
 * houses and out of the town — stay on land (hills, forest, meadow — no
 * lake to wade through at a walk), so the run is a sprint for as long as
 * stamina lasts.
 */
export const SPRINT_ROUTE = {
  world_id: "sprint-e2e-2",
  start: [4.5, 0.5] as const,
  heading: Math.PI,
} as const;

export function startSprintSession({
  world_id = SPRINT_ROUTE.world_id,
  terrain_generator = "biome_v2",
  start = SPRINT_ROUTE.start,
  heading = SPRINT_ROUTE.heading,
  tick_options = {},
  broadcaster: base = createNoOpGameTickStateBroadcaster(),
  setup,
  onTerrainPayload,
}: ISprintSessionOptions = {}): ISprintSession {
  const uid: string = crypto.randomUUID();
  const streamed = new StreamedWorld(server_config.chunk_size);
  const record = recordSprint(server_config.chunk_size);
  // The tick's movement broadcast for the player, set by the broadcaster
  let moved: PlayerMovementEvent | null = null;
  const takeMoved = (): PlayerMovementEvent | null => {
    const event = moved;
    moved = null;
    return event;
  };
  const broadcaster: IGameTickStateBroadcaster = {
    ...base,
    playerMoved: (event) => {
      base.playerMoved(event);
      if (event.uid === uid) moved = event;
    },
    terrainLoaded: (event, to_uid) => {
      base.terrainLoaded(event, to_uid);
      if (to_uid === undefined || to_uid === uid) {
        streamed.receive(event);
        onTerrainPayload?.(event);
      }
    },
    skillsUpdated: (event, to_uid) => {
      base.skillsUpdated(event, to_uid);
      if (to_uid === uid) record.onSkills(event);
    },
  };
  let state: ILorahworldServerGameState = structuredClone(
    createDefaultGameState(world_id, { mob_spawning: "no-mobs" }),
  );
  setup?.(state);
  const runTick = (inputs: readonly TGameTickInput[], options: Partial<IGameTickRunOptions> = {}): void => {
    state = gameTick({
      state,
      inputs,
      server_config,
      world_id,
      world_time_epoch_ms: Date.now(),
      terrain_generator,
      broadcaster,
      logger: silent,
      ...tick_options,
      ...options,
    }).state;
  };

  // Join, spawn, then stand on the ground at the start
  runTick([
    {
      type: "join",
      uid,
      character: {
        character_id: crypto.randomUUID(),
        owner_uid: uid,
        name: `sprint-${uid.slice(0, 8)}`,
        appearance: DefaultCharacterAppearance,
      },
    },
  ]);
  // Spawn at the start rather than a random spot by the plaza: the server
  // stands the body on the ground there and streams the square around it
  state.player_spawn_locations[uid] = [start[0], 0, start[1]];
  for (let n = 0; n < 5 * server_config.respawn_time && !state.player_positions[uid]; n++) {
    runTick([]);
  }
  // Joining pushed the square around the random spot it was first given,
  // spawning the square around the start: the sprint is judged on its own
  streamed.countResendsFromNow();

  const client = new PhysicsEngine();
  client.setMovementFriction({ ground_friction: state.ground_friction, air_friction: state.air_friction });
  client.addPlayer(uid, [...state.player_positions[uid]!.position], [0, 0, 0]);
  client.setPlayerCollisionBody(uid, getPlayerCollisionBody(DefaultCharacterAppearance));
  client.setWorldCollision(streamed.collision);
  const steering = new SprintSteering(heading);
  let sequence = 0;

  return {
    uid,
    get state() {
      return state;
    },
    record,
    streamed,
    position: () => state.player_positions[uid]!.position,
    tick(options = {}) {
      const before = state.player_positions[uid]!.position;
      const { yaw, jump } = steering.next(before);
      const predicted = new Map<number, [number, number, number]>();
      const inputs: TGameTickInput[] = [];
      for (let step = 0; step < substepsAt(state.server_tick); step++) {
        const input = heldInput(uid, sequence++, {
          moveRight: false,
          moveForward: true,
          sprint: true,
          jump: jump && step === 0,
          cameraYaw: yaw,
        });
        client.bufferInput(uid, input);
        client.step(PHYSICS_FIXED_TIMESTEP);
        predicted.set(input.sequence, client.getPosition(uid));
        inputs.push(input);
      }
      const predictedStamina = client.getPlayerStamina(uid);
      takeMoved();
      runTick(inputs, options);
      const server = state.player_positions[uid]!;
      const event: PlayerMovementEvent | null = takeMoved();
      record.onTick({
        position: server.position,
        predicted: predicted.get(server.last_input_sequence ?? -1) ?? null,
        event,
        predicted_stamina: predictedStamina.stamina,
        missing: streamed.missingAround(server.position, server_config.chunk_render_distance),
      });
      // Reconcile to the broadcast, as the client's playerMoved handler does
      if (event) {
        if (event.max_stamina !== undefined) {
          client.setPlayerMaxStamina(uid, event.max_stamina);
        }
        client.reconcile(
          uid,
          event.position,
          event.velocity,
          event.last_input_sequence,
          event.stamina !== undefined
            ? { stamina: event.stamina, exhausted: event.stamina_exhausted ?? false }
            : undefined,
        );
      }
    },
  };
}

export default startSprintSession;
