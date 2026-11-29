"use client";

import type { ReactElement } from "react";
import { Button } from "@schemavaults/ui";
import { Power } from "lucide-react";
import useIsDesktopApp from "@/hooks/useIsDesktopApp";

/**
 * In the desktop app the game is its own window, often fullscreen with no
 * title bar to close it by — and a player holding only a gamepad has no
 * Alt+F4. So the title screen offers the way out: closing the window quits
 * the app. It sits in the title screen's corner, out of the layout, like the
 * sign out button opposite: it only appears once the page knows where it
 * runs, and must not shift the panel when it does. A browser tab gets none.
 */
export default function QuitGameButton(): ReactElement | null {
  const isDesktopApp: boolean = useIsDesktopApp();

  if (!isDesktopApp) {
    return null;
  }

  return (
    <div className="absolute top-4 left-4">
      <Button
        variant="outline"
        className="hover:cursor-pointer flex flex-row gap-2 flex-nowrap"
        onClick={(): void => window.close()}
      >
        <Power className="h-4 w-4" /> Quit
      </Button>
    </div>
  );
}
