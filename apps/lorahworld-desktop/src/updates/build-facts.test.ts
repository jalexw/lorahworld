import { describe, expect, test } from "bun:test";
import { parseBuildFacts } from "./build-facts";

describe("parseBuildFacts", () => {
  test("reads what electron-builder.cjs wrote", () => {
    expect(parseBuildFacts(JSON.stringify({ version: "1.0.0", lorahworld: { signed: true } }))).toEqual({
      signed: true,
    });
    expect(parseBuildFacts(JSON.stringify({ lorahworld: { signed: false } }))).toEqual({ signed: false });
  });

  test("anything else is an unsigned build", () => {
    for (const text of [null, "", "not json", "null", "[]", '{"lorahworld":"yes"}', '{"lorahworld":{"signed":"true"}}']) {
      expect(parseBuildFacts(text)).toEqual({ signed: false });
    }
  });
});
