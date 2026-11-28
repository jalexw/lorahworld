import { describe, expect, test } from "bun:test";
import {
  ADMIN_SIDEBAR_GROUP,
  buildGameDashboardSidebarItems,
  isHrefOutsideGameLayout,
  resolveGameDashboardPageTitle,
} from "./game-dashboard-sidebar-items";

describe("buildGameDashboardSidebarItems", () => {
  test("players get the lobby pages without the admin group", () => {
    const items = buildGameDashboardSidebarItems({ isAdmin: false });
    expect(items).not.toContain(ADMIN_SIDEBAR_GROUP);
    expect(
      items.filter((entry) => entry.type === "dashboard-sidebar-item-group"),
    ).toHaveLength(0);
    expect(items.map((entry) => entry.title)).toEqual([
      "Lobby",
      "Characters",
      "Character Editor",
      "Wiki",
    ]);
  });

  test("a build without the wiki has no link to it", () => {
    const items = buildGameDashboardSidebarItems({
      isAdmin: true,
      isRouteAvailable: (href: string): boolean => href !== "/docs",
    });
    expect(items.map((entry) => entry.title)).toEqual([
      "Lobby",
      "Characters",
      "Character Editor",
      "Admin",
    ]);
  });

  test("admins get the admin group after the lobby pages", () => {
    const items = buildGameDashboardSidebarItems({ isAdmin: true });
    expect(items.at(-1)).toBe(ADMIN_SIDEBAR_GROUP);
    expect(ADMIN_SIDEBAR_GROUP.adminOnly).toBe(true);
    expect(ADMIN_SIDEBAR_GROUP.items.map((item) => item.url)).toEqual([
      "/game/worlds",
    ]);
  });

  test("every url is root-relative so the active item can be resolved", () => {
    for (const entry of buildGameDashboardSidebarItems({ isAdmin: true })) {
      const items =
        entry.type === "dashboard-sidebar-item-group" ? entry.items : [entry];
      for (const item of items) {
        expect(item.url.startsWith("/")).toBe(true);
      }
    }
  });
});

describe("isHrefOutsideGameLayout", () => {
  test("the lobby pages stay in the layout", () => {
    expect(isHrefOutsideGameLayout("/game/lobby")).toBe(false);
    expect(isHrefOutsideGameLayout("/game/worlds")).toBe(false);
    expect(isHrefOutsideGameLayout("/game")).toBe(false);
  });

  test("the wiki and the connect page leave it", () => {
    expect(isHrefOutsideGameLayout("/docs")).toBe(true);
    expect(isHrefOutsideGameLayout("/docs/items")).toBe(true);
    expect(isHrefOutsideGameLayout("/connect")).toBe(true);
    expect(isHrefOutsideGameLayout("/gameplay")).toBe(true);
  });
});

describe("resolveGameDashboardPageTitle", () => {
  test("titles each lobby page", () => {
    expect(resolveGameDashboardPageTitle("/game/lobby")).toBe("Lobby");
    expect(resolveGameDashboardPageTitle("/game/characters")).toBe(
      "Characters",
    );
    expect(resolveGameDashboardPageTitle("/game/character-editor")).toBe(
      "Character Editor",
    );
  });

  test("titles the admin page regardless of who is looking", () => {
    expect(resolveGameDashboardPageTitle("/game/worlds")).toBe("Worlds");
  });

  test("ignores the query string and trailing slash", () => {
    expect(resolveGameDashboardPageTitle("/game/lobby/?debug=1")).toBe("Lobby");
  });

  test("is null off the menu", () => {
    expect(resolveGameDashboardPageTitle("/game/play")).toBeNull();
    expect(resolveGameDashboardPageTitle("/game/welcome")).toBeNull();
    expect(resolveGameDashboardPageTitle(null)).toBeNull();
  });
});
