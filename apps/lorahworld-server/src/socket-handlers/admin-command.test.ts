import { describe, expect, test } from "bun:test";
import { z } from "zod";
import type { IAdminStore } from "@/admin/IAdminStore";
import {
  createAdminCommandHandler,
  type IAdminCommandInvocation,
  type IAdminCommandSpec,
} from "./admin-command";
import type { ISocketHandlerContext } from "./SocketHandlerContext";

const flush = (): Promise<void> =>
  new Promise((resolve) => setTimeout(resolve, 0));

const ADMIN_UID = "22222222-2222-2222-2222-222222222222";
const PLAYER_UID = "33333333-3333-3333-3333-333333333333";

type TEchoResponse = { ok: true; value: number } | { ok: false; reason: string };

/** An admin command that echoes a number, recording what it ran with. */
function echoCommand(
  overrides: Partial<IAdminCommandSpec<{ value: number }, TEchoResponse>> = {},
): {
  spec: IAdminCommandSpec<{ value: number }, TEchoResponse>;
  runs: { value: number; uid: string }[];
} {
  const runs: { value: number; uid: string }[] = [];
  return {
    runs,
    spec: {
      event: "setTime",
      readRequest: ([value]) => ({ value }),
      schema: z.object({ value: z.number() }).strict(),
      invalidRequestReason: ([value]) => `Not a number: ${String(value)}.`,
      notAdminReason: "Only admins can echo.",
      failureReason: "Failed to echo.",
      run: (
        request: { value: number },
        { uid }: IAdminCommandInvocation,
      ): TEchoResponse => {
        runs.push({ value: request.value, uid });
        return { ok: true, value: request.value };
      },
      ...overrides,
    },
  };
}

function listenerFor(
  spec: IAdminCommandSpec<{ value: number }, TEchoResponse>,
  uid: string | undefined,
): (...args: unknown[]) => void {
  const admins: IAdminStore = {
    isAdmin: (candidate: string): Promise<boolean> =>
      Promise.resolve(candidate === ADMIN_UID),
    list: (): Promise<readonly string[]> => Promise.resolve([ADMIN_UID]),
  };
  const context = {
    socket: { id: "socket-1", data: { uid } },
    admins,
  } as unknown as ISocketHandlerContext;
  return createAdminCommandHandler(spec)(context);
}

function collect(): { ack: (response: unknown) => void; responses: unknown[] } {
  const responses: unknown[] = [];
  return { ack: (response) => responses.push(response), responses };
}

describe("createAdminCommandHandler", () => {
  test("runs an admin's valid command and acknowledges its result", async () => {
    const { spec, runs } = echoCommand();
    const { ack, responses } = collect();
    listenerFor(spec, ADMIN_UID)(7, ack);
    await flush();
    expect(runs).toEqual([{ value: 7, uid: ADMIN_UID }]);
    expect(responses).toEqual([{ ok: true, value: 7 }]);
  });

  test("still runs a command sent without an acknowledgement", async () => {
    const { spec, runs } = echoCommand();
    listenerFor(spec, ADMIN_UID)(7);
    await flush();
    expect(runs).toHaveLength(1);
  });

  test("ignores a command without an acknowledgement when one is required", async () => {
    const { spec, runs } = echoCommand({ requireAck: true });
    listenerFor(spec, ADMIN_UID)(7);
    await flush();
    expect(runs).toHaveLength(0);
  });

  test("refuses an unauthenticated socket", async () => {
    const { spec, runs } = echoCommand();
    const { ack, responses } = collect();
    listenerFor(spec, undefined)(7, ack);
    await flush();
    expect(runs).toHaveLength(0);
    expect(responses).toEqual([{ ok: false, reason: "Not authenticated." }]);
  });

  test("explains a request the schema rejects, from the raw arguments", async () => {
    const { spec, runs } = echoCommand();
    const { ack, responses } = collect();
    listenerFor(spec, ADMIN_UID)("seven", ack);
    await flush();
    expect(runs).toHaveLength(0);
    expect(responses).toEqual([{ ok: false, reason: "Not a number: seven." }]);
  });

  test("refuses a player who is not an admin", async () => {
    const { spec, runs } = echoCommand();
    const { ack, responses } = collect();
    listenerFor(spec, PLAYER_UID)(7, ack);
    await flush();
    expect(runs).toHaveLength(0);
    expect(responses).toEqual([{ ok: false, reason: "Only admins can echo." }]);
  });

  test("acknowledges the failure reason when running throws", async () => {
    const { spec } = echoCommand({
      run: (): Promise<TEchoResponse> =>
        Promise.reject(new Error("database unavailable")),
    });
    const { ack, responses } = collect();
    listenerFor(spec, ADMIN_UID)(7, ack);
    await flush();
    expect(responses).toEqual([{ ok: false, reason: "Failed to echo." }]);
  });
});
