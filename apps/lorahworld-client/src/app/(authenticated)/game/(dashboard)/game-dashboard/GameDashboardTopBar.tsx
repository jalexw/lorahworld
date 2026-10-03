"use client";

import type { ReactElement } from "react";
import { usePathname } from "next/navigation";
import type { CustomizableDashboardLayoutComponent } from "@schemavaults/ui";
import type { LorahworldServerConfig } from "@lorahworld/common/LorahworldServerConfig";
import useGameServerConfig from "@/hooks/useGameServerConfig";
import { GameServerChatSheet } from "@/components/game-server-chat";
import { resolveGameDashboardPageTitle } from "./game-dashboard-sidebar-items";
import { pageShowsServerChatInline } from "./inline-server-chat-pages";

// Both are declared at module scope so the layout sees a stable component
// identity across renders (a component created inside the layout's render
// would remount on every navigation).

/** The top bar's title: the current lobby page, with the server's name under it. */
export const GameDashboardTopBarTitle: CustomizableDashboardLayoutComponent =
  function GameDashboardTopBarTitle(): ReactElement {
    const pathname: string = usePathname();
    const config: LorahworldServerConfig | null = useGameServerConfig();
    const title: string = resolveGameDashboardPageTitle(pathname) ?? "Lorahworld";
    return (
      <div className="flex min-w-0 flex-col leading-tight">
        <h2 className="truncate font-display text-lg font-bold tracking-wide">{title}</h2>
        {config && (
          <p className="truncate text-xs font-light text-muted-foreground">
            {config.server_name}
          </p>
        )}
      </div>
    );
  };

/**
 * The top bar's buttons: the server chat, reachable from every lobby page. On
 * the lobby itself the chat panel is already on the page, so the button does
 * not pile up unread notifications there.
 */
export const GameDashboardTopBarButtons: CustomizableDashboardLayoutComponent =
  function GameDashboardTopBarButtons(): ReactElement {
    const pathname: string = usePathname();
    return (
      <GameServerChatSheet
        chatVisibleOnPage={pageShowsServerChatInline(pathname)}
      />
    );
  };
