import "server-only";

// fetch-latest-desktop-release.ts
//
// The latest release of the desktop app, for the /downloads page: asked of
// GitHub's API (no token — the releases are public) and kept for ten minutes,
// so the page costs GitHub a handful of requests an hour however many read
// it, and shows a new release within minutes of the workflow publishing it.
// The repository is `LORAHWORLD_DESKTOP_RELEASES_REPOSITORY`, read where the
// site is deployed (see @lorahworld/common/DesktopRelease).

import {
  desktopReleasesPageUrl,
  latestDesktopReleaseApiUrl,
  parseDesktopReleasesRepository,
  type DesktopReleasesRepository,
} from "@lorahworld/common/DesktopRelease";
import {
  describeDesktopRelease,
  gitHubReleaseSchema,
  type DesktopReleaseListing,
} from "./desktop-release-listing";

/** How long a look at the latest release is reused. */
const REVALIDATE_SECONDS = 600;
const TIMEOUT_MS = 5_000;

export type LatestDesktopRelease =
  | { kind: "listed"; listing: DesktopReleaseListing; releasesPageUrl: string }
  /** No release to offer: none published, the repository not public, GitHub unreachable. */
  | { kind: "unavailable"; releasesPageUrl: string | null };

export async function fetchLatestDesktopRelease(): Promise<LatestDesktopRelease> {
  let repository: DesktopReleasesRepository;
  try {
    repository = parseDesktopReleasesRepository(process.env.LORAHWORLD_DESKTOP_RELEASES_REPOSITORY);
  } catch (e: unknown) {
    console.error("[downloads] The releases repository is misconfigured:", e);
    return { kind: "unavailable", releasesPageUrl: null };
  }
  const releasesPageUrl: string = desktopReleasesPageUrl(repository);
  try {
    const response: Response = await fetch(latestDesktopReleaseApiUrl(repository), {
      headers: {
        Accept: "application/vnd.github+json",
        "X-GitHub-Api-Version": "2022-11-28",
      },
      next: { revalidate: REVALIDATE_SECONDS },
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
    if (!response.ok) {
      // 404: no release yet, or the repository is private
      console.warn(`[downloads] GitHub answered ${response.status} for the latest release.`);
      return { kind: "unavailable", releasesPageUrl };
    }
    const release = gitHubReleaseSchema.safeParse(await response.json());
    if (!release.success) {
      console.warn("[downloads] GitHub's release was not in the expected shape:", release.error.message);
      return { kind: "unavailable", releasesPageUrl };
    }
    const listing: DesktopReleaseListing = describeDesktopRelease(release.data);
    return listing.platforms.length === 0
      ? { kind: "unavailable", releasesPageUrl }
      : { kind: "listed", listing, releasesPageUrl };
  } catch (e: unknown) {
    console.warn("[downloads] Could not reach GitHub for the latest release:", e);
    return { kind: "unavailable", releasesPageUrl };
  }
}
