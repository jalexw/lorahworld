import { describe, expect, test } from "bun:test";
import { parseInsecureUidAuthFlag } from "./config";

describe("parseInsecureUidAuthFlag", () => {
  test.each([undefined, "", "false", "TRUE", "1", "yes", "garbage"])(
    "returns false when the flag is %p",
    (raw_flag_value) => {
      expect(
        parseInsecureUidAuthFlag({
          environment: "development",
          raw_flag_value,
          node_env: "development",
        }),
      ).toBe(false);
    },
  );

  test("returns true in the development environment", () => {
    expect(
      parseInsecureUidAuthFlag({
        environment: "development",
        raw_flag_value: "true",
        node_env: "development",
      }),
    ).toBe(true);
  });

  test("tolerates surrounding whitespace in the flag value", () => {
    expect(
      parseInsecureUidAuthFlag({
        environment: "development",
        raw_flag_value: " true ",
        node_env: "test",
      }),
    ).toBe(true);
  });

  test("returns true in the test environment", () => {
    expect(
      parseInsecureUidAuthFlag({
        environment: "test",
        raw_flag_value: "true",
        node_env: "test",
      }),
    ).toBe(true);
  });

  test("the test environment is authoritative even with NODE_ENV=production (compiled test deployments)", () => {
    expect(
      parseInsecureUidAuthFlag({
        environment: "test",
        raw_flag_value: "true",
        node_env: "production",
      }),
    ).toBe(true);
  });

  test.each(["staging", "production"] as const)(
    "throws in the '%s' environment",
    (environment) => {
      expect(() =>
        parseInsecureUidAuthFlag({
          environment,
          raw_flag_value: "true",
          node_env: "development",
        }),
      ).toThrow(/Refusing to boot/);
    },
  );

  test("throws when NODE_ENV is production in the development environment", () => {
    expect(() =>
      parseInsecureUidAuthFlag({
        environment: "development",
        raw_flag_value: "true",
        node_env: "production",
      }),
    ).toThrow(/NODE_ENV=production/);
  });
});
