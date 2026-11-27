import { describe, expect, test } from "bun:test";
import type { AnnounceServerPlayerListEvent } from "@lorahworld/common/SocketEvents";
import type { ILogger } from "@lorahworld/common/ILogger";
import type { IGameServer } from "@/transport/GameServerTransport";
import type { IAdminStore } from "@/admin/IAdminStore";
import { ServerPlayerListBroadcaster } from "./ServerPlayerListBroadcaster";
import type { TServerPlayerListWorlds } from "./buildServerPlayerList";

const UID = "22222222-2222-2222-2222-222222222222";

const wait = (ms: number): Promise<void> => new Promise((resolve) => setTimeout(resolve, ms));

const silentLogger: ILogger = { log: () => {}, warn: () => {}, error: () => {}, verbose: () => {} };

/** A server with one lobby socket, whose broadcasts are recorded. */
function harness(admins: IAdminStore = { isAdmin: async () => false, list: async () => [] }) {
  const sent: AnnounceServerPlayerListEvent[] = [];
  const server = {
    of: () => ({ sockets: new Map([["socket-1", { id: "socket-1", data: { uid: UID } }]]) }),
    emit: (event: string, payload: AnnounceServerPlayerListEvent): boolean => {
      if (event === "serverPlayerList") {
        sent.push(payload);
      }
      return true;
    },
  } as unknown as IGameServer;
  const worlds: TServerPlayerListWorlds = {
    getSocketCharacter: () => null,
    getSocketWorldId: () => null,
    getPlayerGameMode: () => "survival",
  } as unknown as TServerPlayerListWorlds;
  const broadcaster = new ServerPlayerListBroadcaster({
    server,
    worlds,
    admins,
    logger: silentLogger,
    delay_ms: 5,
  });
  return { broadcaster, sent };
}

describe("ServerPlayerListBroadcaster", () => {
  test("sends the list to everyone a moment after a change", async () => {
    const { broadcaster, sent } = harness();
    broadcaster.schedule();
    expect(sent).toHaveLength(0);
    await wait(30);
    expect(sent).toHaveLength(1);
    expect(sent[0]!.players).toEqual([{ uid: UID, is_admin: false }]);
  });

  test("a burst of changes sends one list", async () => {
    const { broadcaster, sent } = harness();
    broadcaster.schedule();
    broadcaster.schedule();
    broadcaster.schedule();
    await wait(30);
    expect(sent).toHaveLength(1);
  });

  test("a change while a list is being built sends another after it", async () => {
    let release: () => void = () => {};
    let calls = 0;
    const admins: IAdminStore = {
      isAdmin: async () => false,
      list: () => {
        calls++;
        // The first build waits on the admin store until released
        return calls === 1
          ? new Promise<readonly string[]>((resolve) => {
              release = () => resolve([]);
            })
          : Promise.resolve([]);
      },
    };
    const { broadcaster, sent } = harness(admins);
    broadcaster.schedule();
    await wait(20); // the first build has started
    broadcaster.schedule(); // a change it cannot have seen
    release();
    await wait(40);
    expect(sent).toHaveLength(2);
  });

  test("sends nothing once disposed", async () => {
    const { broadcaster, sent } = harness();
    broadcaster.schedule();
    broadcaster.dispose();
    broadcaster.schedule();
    await wait(30);
    expect(sent).toHaveLength(0);
  });

  test("a failing admin store is logged, not thrown, and the next change still sends", async () => {
    let fail = true;
    const admins: IAdminStore = {
      isAdmin: async () => false,
      list: () => (fail ? Promise.reject(new Error("db down")) : Promise.resolve([])),
    };
    const { broadcaster, sent } = harness(admins);
    broadcaster.schedule();
    await wait(30);
    expect(sent).toHaveLength(0);
    fail = false;
    broadcaster.schedule();
    await wait(30);
    expect(sent).toHaveLength(1);
  });
});
