import { describe, it, expect } from "bun:test";
import {
  PLAYER_INPUT_QUEUE_CAPACITY,
  enqueuePlayerInputs,
  takeNextPlayerInput,
  type TPlayerInputQueues,
} from "./player-input-queue";
import type { ClientControlsInput } from "@/ClientControlsInput";

const uid: string = crypto.randomUUID();
const other: string = crypto.randomUUID();

function input(sequence: number, who: string = uid): ClientControlsInput {
  return {
    type: "input",
    moveForward: true,
    moveBackward: false,
    moveLeft: false,
    moveRight: false,
    jump: false,
    crouch: false,
    sprint: false,
    timestamp: sequence,
    uid: who,
    socket_id: "sock1",
    sequence,
    cameraYaw: Math.PI,
  };
}

describe("enqueuePlayerInputs", () => {
  it("appends arrivals in order behind what is already queued", () => {
    const queues = enqueuePlayerInputs({ [uid]: [input(0)] }, new Map([[uid, [input(1), input(2)]]]));
    expect(queues[uid]!.map((i) => i.sequence)).toEqual([0, 1, 2]);
  });

  it("keeps players apart and leaves untouched queues alone", () => {
    const before: TPlayerInputQueues = { [other]: [input(7, other)] };
    const queues = enqueuePlayerInputs(before, new Map([[uid, [input(0)]]]));
    expect(queues[uid]!.map((i) => i.sequence)).toEqual([0]);
    expect(queues[other]).toBe(before[other]!);
    expect(before[uid]).toBeUndefined();
  });

  it("drops the oldest inputs past the capacity", () => {
    const burst: ClientControlsInput[] = [];
    for (let sequence = 0; sequence < PLAYER_INPUT_QUEUE_CAPACITY + 3; sequence++) {
      burst.push(input(sequence));
    }
    const queues = enqueuePlayerInputs({}, new Map([[uid, burst]]));
    expect(queues[uid]).toHaveLength(PLAYER_INPUT_QUEUE_CAPACITY);
    expect(queues[uid]![0]!.sequence).toBe(3);
    expect(queues[uid]![PLAYER_INPUT_QUEUE_CAPACITY - 1]!.sequence).toBe(
      PLAYER_INPUT_QUEUE_CAPACITY + 2,
    );
  });

  it("ignores empty arrivals", () => {
    const queues = enqueuePlayerInputs({}, new Map([[uid, []]]));
    expect(queues[uid]).toBeUndefined();
  });
});

describe("takeNextPlayerInput", () => {
  it("hands out the oldest queued input and removes it", () => {
    const queues: TPlayerInputQueues = { [uid]: [input(0), input(1)] };
    expect(takeNextPlayerInput(queues, uid, undefined)?.sequence).toBe(0);
    expect(queues[uid]!.map((i) => i.sequence)).toEqual([1]);
    expect(takeNextPlayerInput(queues, uid, undefined)?.sequence).toBe(1);
    expect(queues[uid]).toBeUndefined();
  });

  it("holds the last applied input when nothing is queued", () => {
    const held = input(5);
    expect(takeNextPlayerInput({}, uid, held)).toBe(held);
    expect(takeNextPlayerInput({ [uid]: [] }, uid, held)).toBe(held);
    expect(takeNextPlayerInput({}, uid, undefined)).toBeUndefined();
  });
});
