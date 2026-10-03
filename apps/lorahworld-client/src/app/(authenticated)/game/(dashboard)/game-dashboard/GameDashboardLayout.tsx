"use client";

import { useMemo, type PropsWithChildren, type ReactElement } from "react";
import { usePathname } from "next/navigation";
import {
  DashboardLayout,
  type DashboardSidebarItemsAndGroupsDefinitions,
} from "@schemavaults/ui";
import useIsActiveUserAdmin from "@/hooks/useIsActiveUserAdmin";
import GameDashboardLink from "./GameDashboardLink";
import GameDashboardLogo from "./GameDashboardLogo";
import {
  GameDashboardTopBarButtons,
  GameDashboardTopBarTitle,
} from "./GameDashboardTopBar";
import { LeaveServerSidebarFooter } from "./LeaveServerSidebarFooter";
import { buildGameDashboardSidebarItems } from "./game-dashboard-sidebar-items";

/**
 * The `@schemavaults/ui` dashboard chrome around the lobby pages. It renders
 * inside the `/game` connection providers, so the sidebar, the top bar's chat
 * and the "Leave Server" button all have the live game server connection.
 */
export default function GameDashboardLayout({
  children,
}: PropsWithChildren): ReactElement {
  // Null until the server player list arrives; the admin group appears once
  // the server has flagged this player.
  const isAdmin: boolean | null = useIsActiveUserAdmin();
  const sidebarItems: DashboardSidebarItemsAndGroupsDefinitions = useMemo(
    () => buildGameDashboardSidebarItems({ isAdmin: isAdmin === true }),
    [isAdmin],
  );

  return (
    <DashboardLayout
      wordmark={<span className="text-nowrap font-display text-lg font-bold tracking-wide text-primary">Lorahworld</span>}
      logo={<GameDashboardLogo />}
      Link={GameDashboardLink}
      brandHref="/game/lobby"
      topBarTitle={GameDashboardTopBarTitle}
      topBarButtons={GameDashboardTopBarButtons}
      sidebarFooterContent={LeaveServerSidebarFooter}
      sidebarItems={sidebarItems}
      usePathname={usePathname}
    >
      {children}
    </DashboardLayout>
  );
}
