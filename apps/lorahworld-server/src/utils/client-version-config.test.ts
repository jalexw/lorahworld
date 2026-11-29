import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import path from "node:path";
import semver from "semver";
import {
  DEFAULT_ACCEPTED_CLIENT_VERSIONS,
  MINIMUM_CLIENT_VERSION,
  parseAcceptedClientVersions,
} from "./client-version-config";
import { decideClientVersion } from "@/setup-client-version-middleware";

/** The client this repository builds right now (apps/lorahworld-client/package.json). */
const CURRENT_CLIENT_VERSION: string = (
  JSON.parse(
    readFileSync(
      path.resolve(import.meta.dirname, "../../../lorahworld-client/package.json"),
      "utf8",
    ),
  ) as { version: string }
).version;

describe("MINIMUM_CLIENT_VERSION", () => {
  test("is a plain version", () => {
    expect(semver.valid(MINIMUM_CLIENT_VERSION)).toBe(MINIMUM_CLIENT_VERSION);
  });

  // Raising the minimum past the client's own version would refuse the very
  // client built beside this server: bump the client's version first (the
  // `client-versions` skill)
  test("never runs ahead of the client this repository builds", () => {
    expect(semver.lte(MINIMUM_CLIENT_VERSION, CURRENT_CLIENT_VERSION)).toBe(true);
    expect(decideClientVersion(CURRENT_CLIENT_VERSION, DEFAULT_ACCEPTED_CLIENT_VERSIONS)).toEqual({
      accepted: true,
    });
  });

  test("the default accepts it and everything after, and nothing before", () => {
    expect(DEFAULT_ACCEPTED_CLIENT_VERSIONS).toBe(`>=${MINIMUM_CLIENT_VERSION}`);
    const accepts = (version: string | null): boolean =>
      decideClientVersion(version, DEFAULT_ACCEPTED_CLIENT_VERSIONS).accepted;
    expect(accepts(MINIMUM_CLIENT_VERSION)).toBe(true);
    expect(accepts(semver.inc(MINIMUM_CLIENT_VERSION, "patch"))).toBe(true);
    expect(accepts(semver.inc(MINIMUM_CLIENT_VERSION, "major"))).toBe(true);
    expect(accepts("0.0.0")).toBe(false);
    // Clients from before versions were sent present none
    expect(accepts(null)).toBe(false);
  });
});

describe("parseAcceptedClientVersions", () => {
  test("unset or blank is the built-in minimum", () => {
    expect(parseAcceptedClientVersions(undefined)).toBe(DEFAULT_ACCEPTED_CLIENT_VERSIONS);
    expect(parseAcceptedClientVersions("")).toBe(DEFAULT_ACCEPTED_CLIENT_VERSIONS);
    expect(parseAcceptedClientVersions("   ")).toBe(DEFAULT_ACCEPTED_CLIENT_VERSIONS);
  });

  test("a range set in the environment replaces it, kept as written", () => {
    expect(parseAcceptedClientVersions(" >=0.0.39 ")).toBe(">=0.0.39");
    expect(parseAcceptedClientVersions("^0.1.0")).toBe("^0.1.0");
    expect(parseAcceptedClientVersions(">=0.0.39 <0.2.0")).toBe(">=0.0.39 <0.2.0");
    expect(parseAcceptedClientVersions("0.0.39 || >=0.1.0")).toBe("0.0.39 || >=0.1.0");
    expect(parseAcceptedClientVersions("*")).toBe("*");
  });

  test("refuses to boot on something that is not a range", () => {
    for (const raw of ["0.0.39+", "latest", ">=zero", "v0..1"]) {
      expect(() => parseAcceptedClientVersions(raw)).toThrow(/ACCEPTED_CLIENT_VERSIONS/);
    }
  });
});
