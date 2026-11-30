"use client";

import type { ReactElement } from "react";
import { Button } from "@schemavaults/ui";
import { MonitorDown } from "lucide-react";
import Link from "next/link";

/**
 * The desktop app's downloads, offered from the site's title screen. The
 * app's own title screen has no such link: its export leaves the page out.
 */
export default function DesktopAppLink(): ReactElement {
  return (
    <div className="flex flex-col items-center gap-1">
      <Link href="/downloads" className="flex flex-col items-stretch">
        <Button
          variant="outline"
          className="w-full hover:cursor-pointer flex flex-row gap-2 flex-nowrap"
        >
          <MonitorDown className="h-4 w-4" /> Desktop App
        </Button>
      </Link>
      <p className="text-xs text-muted-foreground">
        For Windows, macOS and Linux — keeps itself up to date.
      </p>
    </div>
  );
}
