import { describe, expect, test } from "bun:test";
import { parseAcceptedClientVersions } from "./client-version-config";

describe("parseAcceptedClientVersions", () => {
  test("unset or blank accepts every client", () => {
    expect(parseAcceptedClientVersions(undefined)).toBeNull();
    expect(parseAcceptedClientVersions("")).toBeNull();
    expect(parseAcceptedClientVersions("   ")).toBeNull();
  });

  test("keeps a range as written, so the refusal quotes what the operator set", () => {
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
