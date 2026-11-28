// game-dashboard-sidebar-items.ts
//
// The dashboard sidebar's pages, as data: the lobby pages every player gets,
// and the admin-only group. Pure, so the menu and the top bar's page title
// can be tested without rendering the layout.

import {
  resolveActiveDashboardSidebarItemPath,
  type DashboardSidebarItemDefinition,
  type DashboardSidebarItemGroupDefinition,
  type DashboardSidebarItemsAndGroupsDefinitions,
} from "@schemavaults/ui";
import { BookOpen, Globe, House, UserPen, Users } from "lucide-react";
import { isRouteInBuild } from "@/lib/static-export/static-export-build";

export const LOBBY_SIDEBAR_ITEM: DashboardSidebarItemDefinition = {
  type: "dashboard-sidebar-item-definition",
  title: "Lobby",
  url: "/game/lobby",
  icon: House,
  tooltip: "Players online, the server chat, and the way into the game",
};

export const CHARACTERS_SIDEBAR_ITEM: DashboardSidebarItemDefinition = {
  type: "dashboard-sidebar-item-definition",
  title: "Characters",
  url: "/game/characters",
  icon: Users,
  tooltip: "Your characters: pick one to play as, create or delete one",
};

export const CHARACTER_EDITOR_SIDEBAR_ITEM: DashboardSidebarItemDefinition = {
  type: "dashboard-sidebar-item-definition",
  title: "Character Editor",
  url: "/game/character-editor",
  icon: UserPen,
  tooltip: "Edit the appearance of the character you selected on the characters page",
};

export const WIKI_SIDEBAR_ITEM: DashboardSidebarItemDefinition = {
  type: "dashboard-sidebar-item-definition",
  title: "Wiki",
  url: "/docs",
  icon: BookOpen,
  tooltip: "The Lorahworld wiki (opens in a new tab)",
};

export const WORLDS_ADMIN_SIDEBAR_ITEM: DashboardSidebarItemDefinition = {
  type: "dashboard-sidebar-item-definition",
  title: "Worlds",
  url: "/game/worlds",
  icon: Globe,
  tooltip: "Every world on the server, loaded or not — inspect and delete",
};

/** The admin-only pages. Display-only gating: the server refuses their commands for everyone else. */
export const ADMIN_SIDEBAR_GROUP: DashboardSidebarItemGroupDefinition = {
  type: "dashboard-sidebar-item-group",
  title: "Admin",
  adminOnly: true,
  items: [WORLDS_ADMIN_SIDEBAR_ITEM],
};

/** Every entry the sidebar can show, admin group included. */
export const ALL_GAME_DASHBOARD_SIDEBAR_ENTRIES: DashboardSidebarItemsAndGroupsDefinitions =
  [
    LOBBY_SIDEBAR_ITEM,
    CHARACTERS_SIDEBAR_ITEM,
    CHARACTER_EDITOR_SIDEBAR_ITEM,
    WIKI_SIDEBAR_ITEM,
    ADMIN_SIDEBAR_GROUP,
  ];

/**
 * The sidebar for one player: the layout only styles an `adminOnly` group,
 * it does not hide it, so the group is left out for everyone but admins.
 * Pages this build does not have (a static export has no wiki) are left out
 * too.
 */
export function buildGameDashboardSidebarItems({
  isAdmin,
  isRouteAvailable = isRouteInBuild,
}: {
  isAdmin: boolean;
  /** Whether the build has a page at a sidebar item's url. */
  isRouteAvailable?: (href: string) => boolean;
}): DashboardSidebarItemsAndGroupsDefinitions {
  return ALL_GAME_DASHBOARD_SIDEBAR_ENTRIES.filter((entry): boolean => {
    if (entry.type === "dashboard-sidebar-item-group") {
      return isAdmin || !entry.adminOnly;
    }
    return isRouteAvailable(entry.url);
  });
}

/**
 * Whether a sidebar href leaves the `/game` layout. Navigating there in place
 * would unmount the game server connection, so such links open in a new tab.
 */
export function isHrefOutsideGameLayout(href: string): boolean {
  return href !== "/game" && !href.startsWith("/game/");
}

/**
 * The title of the lobby page at `pathname` for the top bar, or null when no
 * sidebar entry claims it. Resolved against every entry (the admin group
 * included) so an admin page is titled even for a visitor who cannot see its
 * link.
 */
export function resolveGameDashboardPageTitle(
  pathname: string | null | undefined,
): string | null {
  const activePath: string | null = resolveActiveDashboardSidebarItemPath(
    ALL_GAME_DASHBOARD_SIDEBAR_ENTRIES,
    pathname,
  );
  if (activePath === null) {
    return null;
  }
  for (const entry of ALL_GAME_DASHBOARD_SIDEBAR_ENTRIES) {
    const items: readonly DashboardSidebarItemDefinition[] =
      entry.type === "dashboard-sidebar-item-group" ? entry.items : [entry];
    for (const item of items) {
      if (item.url === activePath) {
        return item.title;
      }
    }
  }
  return null;
}
