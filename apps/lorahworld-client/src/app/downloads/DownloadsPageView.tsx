"use client";

import type { ReactElement } from "react";
import Link from "next/link";
import { Button } from "@schemavaults/ui";
import { ExternalLink, Gamepad2 } from "lucide-react";
import TitleScreen from "@/components/title-screen/TitleScreen";
import type { DesktopPlatformDownloads } from "@/lib/desktop-downloads/desktop-release-listing";
import type { LatestDesktopRelease } from "@/lib/desktop-downloads/fetch-latest-desktop-release";
import PlatformDownloadsCard from "./PlatformDownloadsCard";
import useDetectedDesktopPlatform from "./useDetectedDesktopPlatform";

const LINK_CLASS = "text-primary underline-offset-4 hover:underline";

function ReleaseHeading({ latest }: { latest: LatestDesktopRelease }): ReactElement {
  return (
    <div className="flex flex-col items-center gap-1 text-center">
      <h2 className="font-display text-2xl font-bold tracking-wide text-primary">Download Lorahworld</h2>
      {latest.kind === "listed" ? (
        <p className="text-sm text-muted-foreground">
          Version {latest.listing.version}
          {latest.listing.publishedOn !== null && <> · released {latest.listing.publishedOn}</>}
          {" · "}
          <a href={latest.listing.releaseUrl} className={LINK_CLASS}>
            What&apos;s new
          </a>
        </p>
      ) : (
        <p className="text-sm text-muted-foreground">
          The desktop app has no release to download right now — check back soon.
        </p>
      )}
    </div>
  );
}

/**
 * The /downloads page: the latest release for Windows, macOS and Linux,
 * the reader's own platform first and edged in gold (once the page knows it,
 * in the browser).
 */
export default function DownloadsPageView({ latest }: { latest: LatestDesktopRelease }): ReactElement {
  const detected = useDetectedDesktopPlatform();
  const platforms: DesktopPlatformDownloads[] = latest.kind === "listed" ? latest.listing.platforms : [];
  // The reader's platform first; the others in their usual order
  const ordered: DesktopPlatformDownloads[] = [
    ...platforms.filter((entry) => entry.platform === detected),
    ...platforms.filter((entry) => entry.platform !== detected),
  ];

  return (
    <TitleScreen tagline="The game in a window of its own" panelClassName="max-w-4xl p-6">
      <div className="flex flex-col gap-6">
        <ReleaseHeading latest={latest} />

        {ordered.length > 0 && (
          <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
            {ordered.map((entry) => (
              <PlatformDownloadsCard key={entry.platform} entry={entry} highlighted={entry.platform === detected} />
            ))}
          </div>
        )}

        <p className="text-center text-sm text-muted-foreground">
          Online play with your account and offline single-player, fullscreen, with a gamepad if you
          like. The Windows installer, the macOS app and the AppImage keep themselves up to date: a new
          version downloads in the background and installs when you quit.
        </p>

        <nav aria-label="More" className="flex flex-col items-center justify-center gap-3 sm:flex-row">
          <Link href="/" className="flex flex-col items-stretch">
            <Button variant="outline" className="hover:cursor-pointer flex flex-row gap-2 flex-nowrap">
              <Gamepad2 className="h-4 w-4" /> Play in your browser
            </Button>
          </Link>
          {latest.releasesPageUrl !== null && (
            <a href={latest.releasesPageUrl} className="flex flex-col items-stretch">
              <Button variant="ghost" className="hover:cursor-pointer flex flex-row gap-2 flex-nowrap">
                <ExternalLink className="h-4 w-4" /> Every release on GitHub
              </Button>
            </a>
          )}
        </nav>
      </div>
    </TitleScreen>
  );
}
