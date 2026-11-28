import { describe, expect, test } from "bun:test";
import { FALLBACK_CONTENT_TYPE, contentTypeOf, isHtmlFile } from "./content-types";

describe("contentTypeOf", () => {
  test("names what the pages are made of", () => {
    expect(contentTypeOf("index.html")).toBe("text/html; charset=utf-8");
    expect(contentTypeOf("_next/static/chunks/0abc.js")).toBe("text/javascript; charset=utf-8");
    expect(contentTypeOf("_next/static/chunks/0abc.css")).toBe("text/css; charset=utf-8");
    expect(contentTypeOf("_next/static/media/cinzel.p.WOFF2")).toBe("font/woff2");
    expect(contentTypeOf("items/arrow.png")).toBe("image/png");
  });

  test("the router's data is plain text, whatever dots its name holds", () => {
    expect(contentTypeOf("game/lobby/__next.game.lobby.__PAGE__.txt")).toBe(
      "text/plain; charset=utf-8",
    );
  });

  test("anything else is an opaque binary", () => {
    expect(contentTypeOf("LICENSE")).toBe(FALLBACK_CONTENT_TYPE);
    expect(contentTypeOf(".hidden")).toBe(FALLBACK_CONTENT_TYPE);
    expect(contentTypeOf("archive.tar.xz")).toBe(FALLBACK_CONTENT_TYPE);
    expect(contentTypeOf("dir.html/file")).toBe(FALLBACK_CONTENT_TYPE);
  });
});

describe("isHtmlFile", () => {
  test("pages only", () => {
    expect(isHtmlFile("game/lobby.html")).toBe(true);
    expect(isHtmlFile("game/lobby.txt")).toBe(false);
  });
});
