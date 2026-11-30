import { describe, expect, test } from "bun:test";
import { CLIENT_VERSION_REFUSED } from "@lorahworld/common/ClientVersion";
import {
  describeGameServerConnectError,
  type ConnectErrorContext,
} from "./describe-connect-error";

const BROWSER: ConnectErrorContext = {
  isDesktopApp: false,
  desktopDownloadUrl: "/downloads",
};
const DESKTOP: ConnectErrorContext = { ...BROWSER, isDesktopApp: true };

function refused(client_version: string | null): Error & { data: unknown } {
  return Object.assign(new Error("server's own wording"), {
    data: { code: CLIENT_VERSION_REFUSED, client_version, accepted_client_versions: ">=0.0.40" },
  });
}

describe("describeGameServerConnectError", () => {
  test("any other refusal shows the server's message, with nothing to do about it", () => {
    expect(
      describeGameServerConnectError(new Error("unauthorized: incorrect game server password"), BROWSER),
    ).toEqual({
      title: "Game server refused the connection!",
      description: "unauthorized: incorrect game server password",
      remedy: null,
    });
    // A data payload that is not a version refusal changes nothing
    const other = Object.assign(new Error("nope"), { data: { code: "something_else" } });
    expect(describeGameServerConnectError(other, BROWSER).remedy).toBeNull();
  });

  test("a refused version in the desktop app offers to update it", () => {
    const notice = describeGameServerConnectError(refused("0.0.39"), DESKTOP);
    expect(notice.title).toBe("Update Lorahworld to join this server");
    expect(notice.description).toContain(">=0.0.40");
    expect(notice.description).toContain("version 0.0.39");
    expect(notice.description).toContain("Update the app");
    expect(notice.remedy).toEqual({ kind: "update-app", url: "/downloads" });
  });

  test("a refused version in a browser offers a reload", () => {
    const notice = describeGameServerConnectError(refused("0.0.39"), BROWSER);
    expect(notice.description).toContain("Reload the page");
    expect(notice.remedy).toEqual({ kind: "reload" });
  });

  test("a client that presented no version is 'an older version'", () => {
    expect(describeGameServerConnectError(refused(null), BROWSER).description).toContain(
      "this is an older version",
    );
  });
});
