// sprint-record.ts
//
// What a sprint session saw, tick by tick: how far and across how many
// chunk borders the player got, how far the client's prediction ever was
// from the server (position and stamina), the most chunks the client
// lacked near the player, and the stamina's course — sprinting, running
// dry, recovering — and the stamina tree's experience from sprinting.

import ChunkCoordinates from "@lorahworld/common/ChunkCoordinates";
import type { PlayerMovementEvent } from "@lorahworld/common/player";
import type { AnnounceSkillsUpdatedEvent } from "@lorahworld/common/SocketEvents";

export interface ISprintTick {
  position: readonly [number, number, number];
  /** The client's prediction for the step the server acknowledged. */
  predicted: readonly [number, number, number] | null;
  /** This tick's movement broadcast for the player. */
  event: PlayerMovementEvent | null;
  /** The client's predicted stamina after the tick's steps. */
  predicted_stamina: number;
  /** Chunks within the push radius the client lacked after the tick. */
  missing: number;
}

export interface ISprintRecord {
  ticks: number;
  /** Chunk borders crossed. */
  crossings: number;
  /** Straight-line distance from the start (world units). */
  distance: number;
  /** Distance walked, tick by tick. */
  path_length: number;
  worst_misprediction: number;
  worst_stamina_misprediction: number;
  most_missing_chunks: number;
  sprinting_ticks: number;
  /** Ran dry at least once, and sprinted again after. */
  exhausted: boolean;
  sprinted_after_exhaustion: boolean;
  /** The stamina tree's experience in the latest snapshot. */
  stamina_experience: number;
  onTick: (tick: ISprintTick) => void;
  onSkills: (event: AnnounceSkillsUpdatedEvent) => void;
}

export function recordSprint(chunk_size: number): ISprintRecord {
  let start: readonly [number, number, number] | null = null;
  let last: readonly [number, number, number] | null = null;
  let lastChunk: string | null = null;
  const record: ISprintRecord = {
    ticks: 0,
    crossings: 0,
    distance: 0,
    path_length: 0,
    worst_misprediction: 0,
    worst_stamina_misprediction: 0,
    most_missing_chunks: 0,
    sprinting_ticks: 0,
    exhausted: false,
    sprinted_after_exhaustion: false,
    stamina_experience: 0,
    onTick({ position, predicted, event, predicted_stamina, missing }) {
      record.ticks++;
      start ??= position;
      if (last) {
        record.path_length += Math.hypot(position[0] - last[0], position[2] - last[2]);
      }
      last = [...position];
      record.distance = Math.hypot(position[0] - start[0], position[2] - start[2]);
      const chunk = ChunkCoordinates.fromWorldPositionTuple([...position], chunk_size).chunk_id;
      if (lastChunk !== null && chunk !== lastChunk) {
        record.crossings++;
      }
      lastChunk = chunk;
      if (predicted) {
        record.worst_misprediction = Math.max(
          record.worst_misprediction,
          Math.hypot(position[0] - predicted[0], position[1] - predicted[1], position[2] - predicted[2]),
        );
      }
      if (event?.stamina !== undefined) {
        record.worst_stamina_misprediction = Math.max(
          record.worst_stamina_misprediction,
          Math.abs(event.stamina - predicted_stamina),
        );
      }
      record.most_missing_chunks = Math.max(record.most_missing_chunks, missing);
      if (event?.sprinting) {
        record.sprinting_ticks++;
        if (record.exhausted) {
          record.sprinted_after_exhaustion = true;
        }
      }
      if (event?.stamina_exhausted) {
        record.exhausted = true;
      }
    },
    onSkills(event) {
      record.stamina_experience = event.skills.stamina?.experience ?? 0;
    },
  };
  return record;
}

export default recordSprint;
