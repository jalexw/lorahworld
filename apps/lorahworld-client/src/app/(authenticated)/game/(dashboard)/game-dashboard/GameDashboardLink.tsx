"use client";

import type { ReactElement } from "react";
import Link from "next/link";
import type { DashboardLayoutProps } from "@schemavaults/ui";
import { isHrefOutsideGameLayout } from "./game-dashboard-sidebar-items";

type GameDashboardLinkProps = Parameters<DashboardLayoutProps["Link"]>[0];

/**
 * The `next/link` adapter the dashboard renders its sidebar and brand links
 * with. Links that leave the `/game` layout (the wiki) open in a new tab, so
 * following one does not tear down the game server connection.
 */
export default function GameDashboardLink({
  href,
  className,
  onClick,
  children,
  "aria-current": ariaCurrent,
}: GameDashboardLinkProps): ReactElement {
  const outside: boolean = isHrefOutsideGameLayout(href);
  return (
    <Link
      href={href}
      className={className}
      onClick={onClick}
      aria-current={ariaCurrent}
      target={outside ? "_blank" : undefined}
      rel={outside ? "noopener noreferrer" : undefined}
    >
      {children}
    </Link>
  );
}
