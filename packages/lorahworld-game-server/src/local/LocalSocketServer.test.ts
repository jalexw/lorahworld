import { describe, expect, test } from "bun:test";
import type { IGameServerSocket } from "@/transport/GameServerTransport";
import { LocalSocketServer } from "./LocalSocketServer";
import type { TLocalServerPacket } from "./local-socket-protocol";

/** Connect `count` clients, each recording the event names it is sent. */
function connectClients(server: LocalSocketServer, count: number) {
  const sockets: IGameServerSocket[] = [];
  server.on("connection", (socket) => sockets.push(socket));
  const received: string[][] = [];
  for (let i = 0; i < count; i++) {
    const inbox: string[] = [];
    received.push(inbox);
    server.connect({ uid: `uid-${i}` }, (packet: TLocalServerPacket) => {
      if (packet.type === "event") {
        inbox.push(packet.event);
      }
    });
  }
  return { sockets, received };
}

describe("LocalSocketServer rooms", () => {
  test("to(room) reaches the sockets in that room", async () => {
    const server = new LocalSocketServer();
    const { sockets, received } = connectClients(server, 2);
    await sockets[0]!.join("a");
    server.to("a").emit("serverShuttingDown", { type: "serverShuttingDown", server_timestamp: 1 });
    expect(received.map((inbox) => inbox.filter((e) => e === "serverShuttingDown").length)).toEqual([1, 0]);
  });

  test("to([rooms]) reaches the sockets in any of them, each once", async () => {
    const server = new LocalSocketServer();
    const { sockets, received } = connectClients(server, 3);
    await sockets[0]!.join("a");
    await sockets[0]!.join("b");
    await sockets[1]!.join("b");
    await sockets[2]!.join("c");
    server.to(["a", "b"]).emit("serverShuttingDown", { type: "serverShuttingDown", server_timestamp: 1 });
    expect(received.map((inbox) => inbox.filter((e) => e === "serverShuttingDown").length)).toEqual([1, 1, 0]);
  });
});
