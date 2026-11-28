import { afterAll, beforeAll, describe, expect, test } from "bun:test";
import { mkdir, mkdtemp, rm, writeFile } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { createStaticExportServer, type StaticExportServer } from "./serve-static-export";

const POLICY = "default-src 'self'";
let directory: string;
let root: string;
let serve: StaticExportServer;

beforeAll(async () => {
  directory = await mkdtemp(path.join(os.tmpdir(), "lorahworld-desktop-static-"));
  root = path.join(directory, "out");
  await mkdir(path.join(root, "game", "lobby"), { recursive: true });
  await mkdir(path.join(root, "_next", "static", "chunks"), { recursive: true });
  await writeFile(path.join(root, "index.html"), "<h1>title</h1>");
  await writeFile(path.join(root, "404.html"), "<h1>lost</h1>");
  await writeFile(path.join(root, "game", "lobby.html"), "<h1>lobby</h1>");
  await writeFile(path.join(root, "game", "lobby.txt"), "rsc");
  await writeFile(path.join(root, "game", "lobby", "__next._tree.txt"), "tree");
  await writeFile(path.join(root, "_next", "static", "chunks", "app.js"), "console.log(1)");
  // A neighbour of the root that shares its name's prefix, and a secret above it
  await mkdir(path.join(directory, "out-secrets"), { recursive: true });
  await writeFile(path.join(directory, "out-secrets", "key.txt"), "secret");
  await writeFile(path.join(directory, "secret.txt"), "secret");
  serve = createStaticExportServer({ root, contentSecurityPolicy: POLICY });
});

afterAll(async () => {
  await rm(directory, { recursive: true, force: true });
});

describe("createStaticExportServer", () => {
  test("serves the index page with the content security policy", async () => {
    const response = await serve("/", "GET");
    expect(response.status).toBe(200);
    expect(response.headers.get("content-type")).toBe("text/html; charset=utf-8");
    expect(response.headers.get("content-security-policy")).toBe(POLICY);
    expect(response.headers.get("cache-control")).toBe("no-cache");
    expect(await response.text()).toBe("<h1>title</h1>");
  });

  test("a page's path finds its html; its router data keeps its own files", async () => {
    expect(await (await serve("/game/lobby", "GET")).text()).toBe("<h1>lobby</h1>");
    expect(await (await serve("/game/lobby/", "GET")).text()).toBe("<h1>lobby</h1>");
    const data = await serve("/game/lobby.txt", "GET");
    expect(data.headers.get("content-type")).toBe("text/plain; charset=utf-8");
    expect(data.headers.get("content-security-policy")).toBeNull();
    expect(await data.text()).toBe("rsc");
    expect(await (await serve("/game/lobby/__next._tree.txt", "GET")).text()).toBe("tree");
  });

  test("build assets are cached for good", async () => {
    const response = await serve("/_next/static/chunks/app.js", "GET");
    expect(response.headers.get("content-type")).toBe("text/javascript; charset=utf-8");
    expect(response.headers.get("cache-control")).toBe("public, max-age=31536000, immutable");
    expect(response.headers.get("x-content-type-options")).toBe("nosniff");
  });

  test("an unknown path gets the not-found page, as a 404", async () => {
    const response = await serve("/docs/items", "GET");
    expect(response.status).toBe(404);
    expect(await response.text()).toBe("<h1>lost</h1>");
  });

  test("a directory is not a file", async () => {
    expect((await serve("/game", "GET")).status).toBe(404);
    expect((await serve("/_next/static", "GET")).status).toBe(404);
  });

  test("never reads outside the export", async () => {
    for (const pathname of [
      "/../secret.txt",
      "/%2e%2e/secret.txt",
      "/game/../../secret.txt",
      "/..%2fout-secrets/key.txt",
      "/../out-secrets/key.txt",
    ]) {
      const response = await serve(pathname, "GET");
      expect(response.status).toBe(404);
      expect(await response.text()).not.toContain("secret");
    }
  });

  test("HEAD answers without a body; anything but a read is refused", async () => {
    const head = await serve("/", "HEAD");
    expect(head.status).toBe(200);
    expect(head.headers.get("content-length")).toBe("14");
    expect(await head.text()).toBe("");
    const post = await serve("/", "POST");
    expect(post.status).toBe(405);
    expect(post.headers.get("allow")).toBe("GET, HEAD");
  });
});
