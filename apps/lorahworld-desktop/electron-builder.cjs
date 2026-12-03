// electron-builder.cjs
//
// Packages the desktop app: `bun run package` (every target of this
// platform) or `bun run package:dir` (the unpacked app only, for a look).
//
// What ships is the bundled main process (dist/main.cjs — it has no runtime
// dependencies, so no node_modules) and, beside the app as plain files, the
// client's static export: build it first with `bun run build:static` in
// apps/lorahworld-client.
//
// The app's version is the client's (apps/lorahworld-client/package.json),
// not this shell's: the app *is* the client, it presents that version to game
// servers, and each version of it is published as a release
// (.github/workflows/desktop.yml). JavaScript rather than YAML so it can say
// so, and read the signing and release settings from the environment:
// electron-builder finds `electron-builder.cjs` on its own.
//
// Updates: the app reads its releases' update metadata from GitHub
// (src/updates/). `publish` names the repository; electron-builder writes it
// into the package (resources/app-update.yml) and writes the metadata
// (latest.yml, latest-mac.yml, latest-linux.yml, *.blockmap) beside the
// installers. It uploads nothing itself (`--publish never`): the workflow
// attaches all of it to the release.
//
// Signing happens when the environment holds the credentials, and not
// otherwise (see the workflow):
//
//   - macOS: CSC_LINK / CSC_KEY_PASSWORD (a Developer ID Application
//     certificate, .p12) sign the app; APPLE_ID, APPLE_APP_SPECIFIC_PASSWORD
//     and APPLE_TEAM_ID (or an App Store Connect API key) notarize it.
//     Without a certificate the app is still signed, ad hoc (macSigning()).
//   - Windows: Azure Trusted Signing with AZURE_TRUSTED_SIGNING_ENDPOINT,
//     _ACCOUNT, _CERTIFICATE_PROFILE and _PUBLISHER_NAME (the Entra app's
//     AZURE_TENANT_ID / AZURE_CLIENT_ID / AZURE_CLIENT_SECRET authenticate),
//     or a certificate file in WIN_CSC_LINK / WIN_CSC_KEY_PASSWORD.

const path = require("node:path");
const { readFileSync } = require("node:fs");

/** The client's version, which the packaged app and its installers carry. */
const clientVersion = JSON.parse(
  readFileSync(path.join(__dirname, "..", "lorahworld-client", "package.json"), "utf8"),
).version;

/**
 * Where the releases are published, `owner/repo` (as
 * @lorahworld/common/DesktopRelease's DEFAULT_DESKTOP_RELEASES_REPOSITORY;
 * src/updates/release-feed.test.ts keeps the two the same).
 */
const DEFAULT_RELEASES_REPOSITORY = "jalexw/lorahworld";

function releasesRepository() {
  const text = (process.env.LORAHWORLD_DESKTOP_RELEASES_REPOSITORY || "").trim() || DEFAULT_RELEASES_REPOSITORY;
  const [owner, repo, ...rest] = text.split("/");
  if (!owner || !repo || rest.length > 0) {
    throw new TypeError(`LORAHWORLD_DESKTOP_RELEASES_REPOSITORY must be 'owner/repo', got '${text}'`);
  }
  return { owner, repo };
}

/** Azure Trusted Signing, when the workflow configured it. */
function azureSignOptions() {
  const endpoint = process.env.AZURE_TRUSTED_SIGNING_ENDPOINT;
  if (!endpoint) {
    return null;
  }
  return {
    endpoint,
    codeSigningAccountName: process.env.AZURE_TRUSTED_SIGNING_ACCOUNT,
    certificateProfileName: process.env.AZURE_TRUSTED_SIGNING_CERTIFICATE_PROFILE,
    publisherName: process.env.AZURE_TRUSTED_SIGNING_PUBLISHER_NAME,
  };
}

/**
 * How the macOS app is signed when no certificate is given: ad hoc ("-").
 *
 * An app with no signature at all cannot be: Electron ships its framework
 * signed, and packaging rewrites the bundle — the renamed executable, the
 * Info.plist, the app's files and, above all, the fuses flipped in the
 * framework binary — so the old signature no longer matches. Once
 * downloaded (quarantined), Gatekeeper calls such an app "damaged" and
 * offers only to move it to the Trash, and on Apple silicon there is no
 * getting past that. electron-builder does not fall back to ad hoc signing
 * by itself: without an identity it skips signing.
 *
 * An ad hoc signature is whole and valid, just not tied to a developer:
 * macOS asks the player to allow the app once (System Settings → Privacy &
 * Security → Open Anyway; a right click → Open before macOS 15) and then
 * opens it like any other. Only a Developer ID certificate and
 * notarization take that step away (README.md, "Signing").
 *
 * A certificate (CSC_LINK), or an identity in the keychain named with
 * CSC_NAME on a Mac of your own, signs for real instead.
 */
function macSigning() {
  if (process.env.CSC_LINK || process.env.CSC_NAME) {
    return {};
  }
  return {
    identity: "-",
    // The hardened runtime is for notarization, which an ad hoc signature
    // cannot have; and its library validation would refuse Electron's
    // framework, whose signature names no team the app's does
    hardenedRuntime: false,
    // No timestamp authority countersigns an ad hoc signature
    timestamp: "none",
  };
}

/**
 * Whether this platform's package is signed by a developer: the app reads it
 * back (src/updates/build-facts.ts) — macOS installs updates only over an app
 * signed with a Developer ID, which an ad hoc signature is not.
 */
function isSigned() {
  switch (process.platform) {
    case "darwin":
      return Boolean(process.env.CSC_LINK);
    case "win32":
      return Boolean(azureSignOptions() || process.env.WIN_CSC_LINK || process.env.CSC_LINK);
    default:
      return false;
  }
}

/** @type {import("electron-builder").Configuration} */
module.exports = {
  appId: "ca.jalexw.lorahworld",
  productName: "Lorahworld",
  extraMetadata: { version: clientVersion, lorahworld: { signed: isSigned() } },

  directories: { output: "release" },

  files: ["dist/main.cjs", "package.json"],

  extraResources: [{ from: "../lorahworld-client/out", to: "web" }],

  asar: true,
  // The update feed (see above). Uploading is the workflow's: every script
  // and the workflow pass `--publish never`.
  publish: { provider: "github", ...releasesRepository(), releaseType: "release" },
  // Nothing native to rebuild, and no dependencies to collect
  npmRebuild: false,
  nodeGypRebuild: false,

  // The unicorn of the site's favicon
  icon: "../lorahworld-client/src/app/icon.png",

  // The packaged binary is the game and nothing else: it cannot be started
  // as a plain Node, be handed code through NODE_OPTIONS or --inspect, or be
  // pointed at another app. Cookies (the session's refresh token among them)
  // are encrypted on disk with the operating system's key store.
  electronFuses: {
    runAsNode: false,
    enableCookieEncryption: true,
    enableNodeOptionsEnvironmentVariable: false,
    enableNodeCliInspectArguments: false,
    onlyLoadAppFromAsar: true,
  },

  linux: {
    target: ["AppImage", "tar.gz"],
    category: "Game",
    executableName: "lorahworld",
    // Ties the running window to the installed launcher (package.json's
    // desktopName becomes the window's app id)
    syncDesktopName: true,
    artifactName: "Lorahworld-${version}-linux-${arch}.${ext}",
  },

  win: {
    target: ["nsis", "zip"],
    artifactName: "Lorahworld-${version}-windows-${arch}.${ext}",
    // Unset: a certificate file in WIN_CSC_LINK, if any, signs instead
    azureSignOptions: azureSignOptions(),
  },

  nsis: {
    artifactName: "Lorahworld-${version}-windows-${arch}-setup.${ext}",
  },

  mac: {
    // The .zip is what the app downloads to update itself
    target: ["dmg", "zip"],
    category: "public.app-category.role-playing-games",
    artifactName: "Lorahworld-${version}-macos-${arch}.${ext}",
    ...macSigning(),
  },
};
