import type { Position } from "./Position";

export interface IPhysicsEngine {
  getPredictedPosition: (object_id: string) => Position;
  setGravity: (gravity_m_per_s: number) => void;
}
