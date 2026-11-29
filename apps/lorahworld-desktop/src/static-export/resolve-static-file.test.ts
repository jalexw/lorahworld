import { describe, expect, test } from "bun:test";
import { resolveStaticFileCandidates } from "./resolve-static-file";

describe("resolveStaticFileCandidates", () => {
  test("the root is the index page", () => {
    expect(resolveStaticFileCandidates("/")).toEqual(["index.html"]);
  });

  test("a page's path finds its .html", () => {
    expect(resolveStaticFileCandidates("/game/lobby")).toEqual([
      "game/lobby",
      "game/lobby.html",
      "game/lobby/index.html",
    ]);
    expect(resolveStaticFileCandidates("/game/lobby/")).toEqual([
      "game/lobby.html",
      "game/lobby/index.html",
    ]);
  });

  test("assets and router data are found under their own names", () => {
    expect(resolveStaticFileCandidates("/_next/static/chunks/a%20b.js")[0]).toBe(
      "_next/static/chunks/a b.js",
    );
    expect(
      resolveStaticFileCandidates("/connect/__next.!KGF1dGhlbnRpY2F0ZWQp.connect.__PAGE__.txt")[0],
    ).toBe("connect/__next.!KGF1dGhlbnRpY2F0ZWQp.connect.__PAGE__.txt");
  });

  test("repeated slashes do not change the file", () => {
    expect(resolveStaticFileCandidates("//items///arrow.png")[0]).toBe("items/arrow.png");
  });

  test("refuses to leave the export's root", () => {
    for (const pathname of [
      "/../secret",
      "/items/../../secret",
      "/items/%2e%2e/secret",
      "/%2e%2e%2fsecret",
      "/items\\..\\secret",
      "/items/%5c..%5csecret",
      "/items/./arrow.png",
      "/items/arrow.png%00.html",
      "/C:/Windows/win.ini",
      "/c%3A/Windows/win.ini",
      "/index.html::$DATA",
      "/%E0%A4%A",
      "relative/path",
    ]) {
      expect({ pathname, candidates: resolveStaticFileCandidates(pathname) }).toEqual({
        pathname,
        candidates: [],
      });
    }
  });
});
