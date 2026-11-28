import { describe, expect, test } from "bun:test";
import {
  CONTENT_SECURITY_POLICY_DIRECTIVES,
  buildContentSecurityPolicy,
} from "./content-security-policy";

function sourcesOf(directive: string): readonly string[] {
  const entry = CONTENT_SECURITY_POLICY_DIRECTIVES.find(([name]) => name === directive);
  if (!entry) {
    throw new Error(`No '${directive}' directive`);
  }
  return entry[1];
}

describe("buildContentSecurityPolicy", () => {
  test("is one header value, a directive per clause", () => {
    const policy: string = buildContentSecurityPolicy();
    expect(policy.startsWith("default-src 'self'; script-src ")).toBe(true);
    expect(policy.split("; ")).toHaveLength(CONTENT_SECURITY_POLICY_DIRECTIVES.length);
    expect(policy).not.toContain("\n");
  });

  test("scripts come from the app's own files and are never built from strings", () => {
    const scripts = sourcesOf("script-src");
    expect(scripts).toContain("'self'");
    expect(scripts).not.toContain("'unsafe-eval'");
    for (const source of scripts) {
      expect(source.startsWith("http")).toBe(false);
      expect(source).not.toBe("*");
    }
  });

  test("nothing is framed, embedded or rebased", () => {
    expect(sourcesOf("object-src")).toEqual(["'none'"]);
    expect(sourcesOf("frame-src")).toEqual(["'none'"]);
    expect(sourcesOf("frame-ancestors")).toEqual(["'none'"]);
    expect(sourcesOf("base-uri")).toEqual(["'self'"]);
  });

  test("the game may reach a game server over TLS or on this machine, never plain HTTP elsewhere", () => {
    const connect = sourcesOf("connect-src");
    expect(connect).toContain("https:");
    expect(connect).toContain("wss:");
    expect(connect).toContain("ws://localhost:*");
    expect(connect).not.toContain("http:");
    expect(connect).not.toContain("ws:");
    expect(connect).not.toContain("*");
  });
});
