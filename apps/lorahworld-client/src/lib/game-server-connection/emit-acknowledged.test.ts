import { describe, expect, test } from "bun:test";
import { emitAcknowledged, type IAcknowledgingSocket } from "./emit-acknowledged";

interface ISentRequest {
  timeoutMs: number;
  event: string;
  args: unknown[];
  ack: (err: Error | null, response?: unknown) => void;
}

/** A socket that records what is sent and lets the test answer it. */
function recordingSocket(): { socket: IAcknowledgingSocket; sent: ISentRequest[] } {
  const sent: ISentRequest[] = [];
  const socket: IAcknowledgingSocket = {
    timeout: (timeoutMs: number) => ({
      emit: (event: string, ...rest: unknown[]): void => {
        const ack = rest.pop() as ISentRequest["ack"];
        sent.push({ timeoutMs, event, args: rest, ack });
      },
    }),
  };
  return { socket, sent };
}

describe("emitAcknowledged", () => {
  test("sends the event and its arguments with the timeout", () => {
    const { socket, sent } = recordingSocket();
    void emitAcknowledged(socket, 1500, "setTime", 0.25, "overworld");
    expect(sent).toHaveLength(1);
    expect(sent[0]!.timeoutMs).toBe(1500);
    expect(sent[0]!.event).toBe("setTime");
    expect(sent[0]!.args).toEqual([0.25, "overworld"]);
  });

  test("sends an event that takes no arguments with only its acknowledgement", () => {
    const { socket, sent } = recordingSocket();
    void emitAcknowledged(socket, 100, "leaveParty");
    expect(sent[0]!.event).toBe("leaveParty");
    expect(sent[0]!.args).toEqual([]);
  });

  test("resolves with the server's answer", async () => {
    const { socket, sent } = recordingSocket();
    const answer = emitAcknowledged(socket, 100, "queryWorlds");
    sent[0]!.ack(null, { ok: false, reason: "Not an admin." });
    expect(await answer).toEqual({ ok: false, reason: "Not an admin." });
  });

  test("rejects when no answer came in time", async () => {
    const { socket, sent } = recordingSocket();
    const answer = emitAcknowledged(socket, 250, "queryWorlds");
    sent[0]!.ack(new Error("operation has timed out"));
    await expect(answer).rejects.toThrow("No response from the server within 250ms.");
  });
});
