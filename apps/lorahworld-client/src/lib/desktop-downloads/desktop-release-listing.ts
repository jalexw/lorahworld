// desktop-release-listing.ts
//
// What the /downloads page lists: the latest release of the desktop app as
// GitHub's API describes it, read down to the packages a player downloads —
// each recognised by its name through @lorahworld/common/DesktopRelease's
// format table, grouped by platform, the one to offer first at the top.
// Update metadata and block maps (the app's, not the player's) are left out.

import { z } from "zod";
import {
  DESKTOP_PLATFORMS,
  DESKTOP_PLATFORM_LABELS,
  classifyDesktopReleaseFile,
  describeDesktopArchitecture,
  type DesktopDownloadFormatId,
  type DesktopPlatform,
  type DesktopReleaseFile,
} from "@lorahworld/common/DesktopRelease";

/** The part of GitHub's release object the page reads. */
export const gitHubReleaseSchema = z.object({
  tag_name: z.string(),
  html_url: z.string().url(),
  published_at: z.string().nullable(),
  assets: z.array(
    z.object({
      name: z.string(),
      size: z.number().int().nonnegative(),
      browser_download_url: z.string().url(),
    }),
  ),
});

export type GitHubRelease = z.infer<typeof gitHubReleaseSchema>;

export interface DesktopDownload {
  formatId: DesktopDownloadFormatId;
  label: string;
  description: string;
  updatesItself: boolean;
  primary: boolean;
  fileName: string;
  url: string;
  /** "142 MB" */
  size: string;
  /** "x64", "Apple silicon" */
  architecture: string;
}

export interface DesktopPlatformDownloads {
  platform: DesktopPlatform;
  /** "Windows" */
  label: string;
  /** The one to offer first, then the rest. */
  downloads: DesktopDownload[];
}

export interface DesktopReleaseListing {
  /** "0.0.43" */
  version: string;
  /** "30 November 2026", or null when GitHub gives no date. */
  publishedOn: string | null;
  /** The release's page on GitHub: its notes, and every file. */
  releaseUrl: string;
  /** Every platform with at least one package, in a fixed order. */
  platforms: DesktopPlatformDownloads[];
}

/** A file's size in a player's words: "142 MB", "980 KB". */
export function formatFileSize(bytes: number): string {
  if (bytes >= 1_000_000_000) {
    return `${(bytes / 1_000_000_000).toFixed(1)} GB`;
  }
  if (bytes >= 1_000_000) {
    return `${Math.round(bytes / 1_000_000)} MB`;
  }
  return `${Math.max(1, Math.round(bytes / 1_000))} KB`;
}

function formatReleaseDate(publishedAt: string | null): string | null {
  if (publishedAt === null) {
    return null;
  }
  const date = new Date(publishedAt);
  if (Number.isNaN(date.getTime())) {
    return null;
  }
  return new Intl.DateTimeFormat("en-GB", {
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  }).format(date);
}

/** The release, as the page lists it. */
export function describeDesktopRelease(release: GitHubRelease): DesktopReleaseListing {
  const files: (DesktopReleaseFile & { url: string; bytes: number })[] = release.assets.flatMap(
    (asset) => {
      const file: DesktopReleaseFile | null = classifyDesktopReleaseFile(asset.name);
      return file === null ? [] : [{ ...file, url: asset.browser_download_url, bytes: asset.size }];
    },
  );
  const platforms: DesktopPlatformDownloads[] = DESKTOP_PLATFORMS.map((platform) => ({
    platform,
    label: DESKTOP_PLATFORM_LABELS[platform],
    downloads: files
      .filter((file) => file.platform === platform)
      .sort((a, b) => Number(b.format.primary) - Number(a.format.primary))
      .map(
        (file): DesktopDownload => ({
          formatId: file.format.id,
          label: file.format.label,
          description: file.format.description,
          updatesItself: file.format.updatesItself,
          primary: file.format.primary,
          fileName: file.fileName,
          url: file.url,
          size: formatFileSize(file.bytes),
          architecture: describeDesktopArchitecture(platform, file.arch),
        }),
      ),
  })).filter((entry) => entry.downloads.length > 0);
  return {
    version: release.tag_name.replace(/^v/, ""),
    publishedOn: formatReleaseDate(release.published_at),
    releaseUrl: release.html_url,
    platforms,
  };
}
