import { describe, expect, test } from "bun:test";
import { createAppRequestHandler, withAppOrigin } from "./app-request-handler";

const APP_ORIGIN = "https://lorahworld.example";

function createHandler(overrides: Partial<Parameters<typeof createAppRequestHandler>[0]> = {}) {
  const errors: unknown[] = [];
  const handle = createAppRequestHandler({
    appOrigin: APP_ORIGIN,
    serveStatic: async (pathname, method) => new Response(`file ${method} ${pathname}`),
    routeAuthSession: async (request) =>
      new URL(request.url).pathname === "/auth/session/whoami"
        ? Response.json({ uid: "player-1" })
        : null,
    forward: async (request) => new Response(`network ${request.url}`),
    onError: (error) => errors.push(error),
    ...overrides,
  });
  return { handle, errors };
}

describe("createAppRequestHandler", () => {
  test("the app's pages come from the export", async () => {
    const { handle } = createHandler();
    const response = await handle(new Request(`${APP_ORIGIN}/game/lobby?x=1#top`));
    expect(await response.text()).toBe("file GET /game/lobby");
  });

  test("the auth session routes are answered before the files", async () => {
    const { handle } = createHandler();
    expect(await (await handle(new Request(`${APP_ORIGIN}/auth/session/whoami`))).json()).toEqual({
      uid: "player-1",
    });
  });

  test("other origins go to the network — lookalikes of the app's included", async () => {
    const { handle } = createHandler();
    for (const url of [
      "https://game.example/lorahworld.api-server-id",
      "https://lorahworld.example.evil.test/",
      "https://lorahworld.example:8443/",
    ]) {
      expect(await (await handle(new Request(url))).text()).toBe(`network ${new URL(url).href}`);
    }
  });

  test("a network failure is a failed request, as in a browser — not an answer", async () => {
    const { handle, errors } = createHandler({
      forward: async () => {
        throw new Error("net::ERR_NAME_NOT_RESOLVED");
      },
    });
    const response = await handle(new Request("https://game.example/lorahworld.healthz"));
    expect(response.type).toBe("error");
    expect(errors).toHaveLength(1);
  });

  test("the app failing to answer its own path is a server error, not a crash", async () => {
    const { handle, errors } = createHandler({
      serveStatic: async () => {
        throw new Error("disk on fire");
      },
    });
    const response = await handle(new Request(`${APP_ORIGIN}/`));
    expect(response.status).toBe(500);
    expect(errors).toHaveLength(1);
  });
});

describe("withAppOrigin", () => {
  test("names the app's origin, whatever the request claimed, and changes nothing else", async () => {
    const request = withAppOrigin(
      new Request("https://game.example/socket/?EIO=4", {
        method: "POST",
        headers: { "content-type": "text/plain", origin: "https://spoofed.test" },
        body: "40",
      }),
      APP_ORIGIN,
    );
    expect(request.url).toBe("https://game.example/socket/?EIO=4");
    expect(request.method).toBe("POST");
    expect(request.headers.get("origin")).toBe(APP_ORIGIN);
    expect(request.headers.get("content-type")).toBe("text/plain");
    expect(await request.text()).toBe("40");
  });
});
