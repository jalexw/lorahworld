// desktop-releases-repository.ts
//
// Where the desktop app's releases are published: a GitHub repository whose
// Releases hold every version's installers and the update metadata the app
// reads to update itself (`latest.yml`, `latest-mac.yml`,
// `latest-linux.yml`). Three readers name the same repository:
//
//   - .github/workflows/desktop.yml publishes each release there;
//   - apps/lorahworld-desktop/electron-builder.cjs writes it into the
//     packaged app's update feed (`app-update.yml`);
//   - the site's /downloads page lists its latest release.
//
// Each reads `LORAHWORLD_DESKTOP_RELEASES_REPOSITORY` (`owner/repo`) and
// falls back to this one. Players download from it without signing in to
// GitHub, so it must be public: this repository itself, or a public
// repository holding only the releases.

/** The repository the releases are published to, unless configured otherwise. */
export const DEFAULT_DESKTOP_RELEASES_REPOSITORY = "jalexw/lorahworld" as const satisfies string;

export interface DesktopReleasesRepository {
  owner: string;
  repo: string;
}

/** GitHub's rules for owner and repository names, loosely: no slashes, no spaces. */
const NAME_PATTERN: RegExp = /^[A-Za-z0-9][A-Za-z0-9._-]*$/;

/**
 * Reads `owner/repo` — the configured value, or the default when it is unset
 * or blank. Throws on anything else, so a typo cannot quietly point the
 * updater or the downloads page somewhere that does not exist.
 */
export function parseDesktopReleasesRepository(
  value: string | undefined | null,
): DesktopReleasesRepository {
  const text: string = value?.trim() || DEFAULT_DESKTOP_RELEASES_REPOSITORY;
  const parts: string[] = text.split("/");
  const [owner, repo] = parts;
  if (
    parts.length !== 2 ||
    owner === undefined ||
    repo === undefined ||
    !NAME_PATTERN.test(owner) ||
    !NAME_PATTERN.test(repo)
  ) {
    throw new TypeError(
      `LORAHWORLD_DESKTOP_RELEASES_REPOSITORY must be 'owner/repo' (a GitHub repository), got '${text}'`,
    );
  }
  return { owner, repo };
}

/** The repository's Releases page on GitHub. */
export function desktopReleasesPageUrl({ owner, repo }: DesktopReleasesRepository): string {
  return `https://github.com/${owner}/${repo}/releases`;
}

/** GitHub's API address for the repository's latest (non-draft, non-prerelease) release. */
export function latestDesktopReleaseApiUrl({ owner, repo }: DesktopReleasesRepository): string {
  return `https://api.github.com/repos/${owner}/${repo}/releases/latest`;
}
