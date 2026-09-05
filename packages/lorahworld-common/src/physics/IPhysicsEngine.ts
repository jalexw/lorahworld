import type { ClientControlsInput } from "@/ClientControlsInput";
import type { TGroundHeightSampler } from "@/Terrain/TerrainGeometry";

export interface IPhysicsEngine {
  // Player lifecycle
  addPlayer(uid: string, position: [number, number, number], velocity: [number, number, number]): void;
  removePlayer(uid: string): void;
  hasPlayer(uid: string): boolean;

  // Input (server-style: set current input, no buffering)
  setPlayerInput(uid: string, input: ClientControlsInput | null): void;

  // The player's Speed stat as a multiplier on their movement force (1 = the
  // base speed). Must match what the server simulates for prediction to hold.
  setPlayerMovementSpeedMultiplier(uid: string, multiplier: number): void;
  getPlayerMovementSpeedMultiplier(uid: string): number;

  // Prediction (client-style: buffer inputs with sequence numbers)
  bufferInput(uid: string, input: ClientControlsInput): void;

  // Server reconciliation
  reconcile(uid: string, serverPosition: [number, number, number], serverVelocity: [number, number, number], lastProcessedSequence: number): void;

  // Simulation
  step(deltaTimeSeconds: number): void;

  // State queries
  getPosition(uid: string): [number, number, number];
  getVelocity(uid: string): [number, number, number];

  // Configuration
  setGravity(gravity_m_per_s: number): void;

  // Terrain-aware ground height; pass null to fall back to flat ground at y=0
  setGroundHeightSampler(sampler: TGroundHeightSampler | null): void;

  // Bulk state management
  setPlayerState(uid: string, position: [number, number, number], velocity: [number, number, number]): void;
  getPlayerIds(): string[];
}
