import "server-only";
import type { Metadata } from "next";
import type { ReactElement } from "react";
import {
  fetchLatestDesktopRelease,
  type LatestDesktopRelease,
} from "@/lib/desktop-downloads/fetch-latest-desktop-release";
import renderAtRequestTime from "@/lib/static-export/renderAtRequestTime";
import DownloadsPageView from "./DownloadsPageView";

export const metadata: Metadata = {
  title: "Download Lorahworld",
  description:
    "Lorahworld for Windows, macOS and Linux: the whole game, online and offline, in a window of its own — and it keeps itself up to date.",
};

/**
 * The desktop app's downloads: the latest release's packages, the reader's
 * own platform first. A page of the site only — the desktop app's export
 * leaves it out (lib/static-export), and the app's own links here are its
 * updater's (apps/lorahworld-desktop/src/updates).
 */
export default async function DownloadsPage(): Promise<ReactElement> {
  // The latest release is looked up when the page is asked for, not baked
  // in when the site is built
  await renderAtRequestTime();
  const latest: LatestDesktopRelease = await fetchLatestDesktopRelease();
  return <DownloadsPageView latest={latest} />;
}
