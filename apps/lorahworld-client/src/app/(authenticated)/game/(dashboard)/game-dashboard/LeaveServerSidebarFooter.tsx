"use client";

import type { ReactElement } from "react";
import {
  Button,
  cn,
  Tooltip,
  TooltipContent,
  TooltipTrigger,
  type CustomizableDashboardLayoutComponent,
} from "@schemavaults/ui";
import { Unplug } from "lucide-react";
import useLeaveGameServer from "@/hooks/useLeaveGameServer";

/**
 * The sidebar footer: a "Leave Server" button that closes the socket and
 * returns to the connect page. Collapsed (icon-only) sidebars show just the
 * icon, with the label in the tooltip.
 */
export const LeaveServerSidebarFooter: CustomizableDashboardLayoutComponent =
  function LeaveServerSidebarFooter({
    useDashboardSidebarOpenState,
  }): ReactElement {
    const { open, mobile } = useDashboardSidebarOpenState();
    const leaveServer = useLeaveGameServer();
    const expanded: boolean = mobile === true || open;

    return (
      <div className="p-2">
        <Tooltip>
          <TooltipTrigger asChild>
            <Button
              variant="outline"
              aria-label="Leave Server"
              onClick={leaveServer}
              className={cn(
                "flex w-full flex-row flex-nowrap items-center gap-2 hover:cursor-pointer",
                !expanded && "justify-center px-0",
              )}
            >
              <Unplug className="h-4 w-4 shrink-0" />
              {expanded && <span className="text-nowrap">Leave Server</span>}
            </Button>
          </TooltipTrigger>
          <TooltipContent side="right">
            Disconnect from the game server
          </TooltipContent>
        </Tooltip>
      </div>
    );
  };

export default LeaveServerSidebarFooter;
