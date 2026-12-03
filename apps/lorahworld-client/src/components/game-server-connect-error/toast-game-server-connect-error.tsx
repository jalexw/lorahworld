"use client";

import { ToastAction, type useToast } from "@schemavaults/ui";
import { DESKTOP_APP_DOWNLOAD_URL, isDesktopAppUserAgent } from "@/lib/desktop-app";
import {
  describeGameServerConnectError,
  type ConnectErrorNotice,
  type ConnectErrorRemedy,
} from "./describe-connect-error";

type Toast = ReturnType<typeof useToast>["toast"];

function RemedyAction({ remedy }: { remedy: ConnectErrorRemedy }) {
  if (remedy.kind === "update-app") {
    return (
      <ToastAction
        altText="Update Lorahworld"
        // The desktop app answers a link to /downloads with its updater: a
        // restart into the downloaded update, or the site's page in the
        // player's browser
        onClick={(): void => void window.open(remedy.url, "_blank", "noopener,noreferrer")}
      >
        Update
      </ToastAction>
    );
  }
  return (
    <ToastAction altText="Reload the page" onClick={(): void => window.location.reload()}>
      Reload
    </ToastAction>
  );
}

/**
 * Tells the player the game server refused their connection — and, when the
 * server does not accept this client's version, how to get one it does (an
 * update in the desktop app, a reload in a browser).
 */
export default function toastGameServerConnectError(
  toast: Toast,
  error: Error & { data?: unknown },
): void {
  const notice: ConnectErrorNotice = describeGameServerConnectError(error, {
    isDesktopApp: isDesktopAppUserAgent(navigator.userAgent),
    desktopDownloadUrl: DESKTOP_APP_DOWNLOAD_URL,
  });
  toast({
    variant: "destructive",
    title: notice.title,
    description: notice.description,
    action: notice.remedy === null ? undefined : <RemedyAction remedy={notice.remedy} />,
  });
}
