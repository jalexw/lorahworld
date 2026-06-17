import type { ClientControlsInput } from "@/ClientControlsInput";
import type { TGroundHeightSampler } from "@/Terrain/TerrainGeometry";

export interface IPhysicsEngine {
  // Player lifecycle
  addPlayer(id: string, position: [number, number, number], velocity: [number, number, number]): void;
  removePlayer(id: string): void;
  hasPlayer(id: string): boolean;

  // Input (server-style: set current input, no buffering)
  setPlayerInput(id: string, input: ClientControlsInput | null): void;

  // Prediction (client-style: buffer inputs with sequence numbers)
  bufferInput(id: string, input: ClientControlsInput): void;

  // Server reconciliation
  reconcile(id: string, serverPosition: [number, number, number], serverVelocity: [number, number, number], lastProcessedSequence: number): void;

  // Simulation
  step(deltaTimeSeconds: number): void;

  // State queries
  getPosition(id: string): [number, number, number];
  getVelocity(id: string): [number, number, number];

  // Configuration
  setGravity(gravity_m_per_s: number): void;

  // Terrain-aware ground height; pass null to fall back to flat ground at y=0
  setGroundHeightSampler(sampler: TGroundHeightSampler | null): void;

  // Bulk state management
  setPlayerState(id: string, position: [number, number, number], velocity: [number, number, number]): void;
  getPlayerIds(): string[];
}
