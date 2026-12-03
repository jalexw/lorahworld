export {
  DEFAULT_DESKTOP_RELEASES_REPOSITORY,
  parseDesktopReleasesRepository,
  desktopReleasesPageUrl,
  latestDesktopReleaseApiUrl,
} from "./desktop-releases-repository";
export type { DesktopReleasesRepository } from "./desktop-releases-repository";
export {
  DESKTOP_PLATFORMS,
  DESKTOP_PLATFORM_LABELS,
  DESKTOP_DOWNLOAD_FORMATS,
  classifyDesktopReleaseFile,
  describeDesktopArchitecture,
} from "./desktop-download-formats";
export type {
  DesktopPlatform,
  DesktopDownloadFormatId,
  DesktopDownloadFormat,
  DesktopReleaseFile,
} from "./desktop-download-formats";
