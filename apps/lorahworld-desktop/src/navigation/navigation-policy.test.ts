import { describe, expect, test } from "bun:test";
import {
  classifyMainWindowNavigation,
  classifySignInWindowNavigation,
  type NavigationOrigins,
} from "./navigation-policy";

const ORIGINS: NavigationOrigins = {
  appOrigin: "https://lorahworld.example",
  authOrigin: "https://auth.example",
};

describe("classifyMainWindowNavigation", () => {
  test("the app's own pages stay in the game's window", () => {
    expect(classifyMainWindowNavigation("https://lorahworld.example/", ORIGINS)).toBe("app");
    expect(
      classifyMainWindowNavigation("https://lorahworld.example/auth/authorize?code=1", ORIGINS),
    ).toBe("app");
  });

  test("the site's downloads page is a request to update, not a page of the app", () => {
    for (const url of [
      "https://lorahworld.example/downloads",
      "https://lorahworld.example/downloads/",
      "https://lorahworld.example/downloads?from=refusal",
    ]) {
      expect({ url, to: classifyMainWindowNavigation(url, ORIGINS) }).toEqual({ url, to: "downloads" });
    }
    expect(classifyMainWindowNavigation("https://lorahworld.example/downloadsx", ORIGINS)).toBe("app");
    // Another site's downloads page is just another site
    expect(classifyMainWindowNavigation("https://evil.test/downloads", ORIGINS)).toBe("external");
  });

  test("the auth server opens in the sign-in window", () => {
    expect(
      classifyMainWindowNavigation("https://auth.example/api/oidc/authorize?client_id=x", ORIGINS),
    ).toBe("sign-in");
  });

  test("lookalikes of the app's origin are other sites", () => {
    for (const url of [
      "https://lorahworld.example.evil.test/",
      "https://evil.test/?https://lorahworld.example/",
      "https://lorahworld.example@evil.test/",
      "https://lorahworld.example:8443/",
      "https://sub.lorahworld.example/",
    ]) {
      expect({ url, to: classifyMainWindowNavigation(url, ORIGINS) }).toEqual({
        url,
        to: "external",
      });
    }
    // The same host without TLS is not the app either
    expect(classifyMainWindowNavigation("http://lorahworld.example/", ORIGINS)).toBe("deny");
  });

  test("only web links are handed to the browser", () => {
    for (const url of [
      "file:///etc/passwd",
      "javascript:alert(1)",
      "data:text/html,<h1>hi</h1>",
      "ms-settings:privacy",
      "http://example.test/",
      "not a url",
      "",
    ]) {
      expect({ url, to: classifyMainWindowNavigation(url, ORIGINS) }).toEqual({ url, to: "deny" });
    }
  });

  test("without an auth server, its pages are just another site", () => {
    expect(
      classifyMainWindowNavigation("https://auth.example/login", { ...ORIGINS, authOrigin: null }),
    ).toBe("external");
  });
});

describe("classifySignInWindowNavigation", () => {
  test("signing in may pass through the auth server and identity providers", () => {
    expect(classifySignInWindowNavigation("https://auth.example/login", ORIGINS)).toBe("continue");
    expect(classifySignInWindowNavigation("https://accounts.idp.test/o/oauth2", ORIGINS)).toBe(
      "continue",
    );
  });

  test("the auth server sending the player to an app page ends the sign-in", () => {
    expect(
      classifySignInWindowNavigation(
        "https://lorahworld.example/auth/authorize?code=abc&state=1",
        ORIGINS,
      ),
    ).toBe("return-to-app");
    expect(classifySignInWindowNavigation("https://lorahworld.example/", ORIGINS)).toBe(
      "return-to-app",
    );
  });

  test("a development auth server may be plain HTTP; nothing else is", () => {
    const development: NavigationOrigins = {
      appOrigin: "http://localhost:4268",
      authOrigin: "http://localhost:6767",
    };
    expect(classifySignInWindowNavigation("http://localhost:6767/login", development)).toBe(
      "continue",
    );
    expect(classifySignInWindowNavigation("http://localhost:4268/auth/authorize", development)).toBe(
      "return-to-app",
    );
    expect(classifySignInWindowNavigation("http://example.test/", development)).toBe("deny");
    expect(classifySignInWindowNavigation("file:///etc/passwd", development)).toBe("deny");
    expect(classifySignInWindowNavigation("nope", development)).toBe("deny");
  });
});
