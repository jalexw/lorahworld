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
// so: electron-builder finds `electron-builder.cjs` on its own.

const path = require("node:path");
const { readFileSync } = require("node:fs");

/** The client's version, which the packaged app and its installers carry. */
const clientVersion = JSON.parse(
  readFileSync(path.join(__dirname, "..", "lorahworld-client", "package.json"), "utf8"),
).version;

/** @type {import("electron-builder").Configuration} */
module.exports = {
  appId: "ca.jalexw.lorahworld",
  productName: "Lorahworld",
  extraMetadata: { version: clientVersion },

  directories: { output: "release" },

  files: ["dist/main.cjs", "package.json"],

  extraResources: [{ from: "../lorahworld-client/out", to: "web" }],

  asar: true,
  // The app does not update itself, and electron-builder publishes nothing:
  // the workflow attaches the installers to the release. No update metadata
  // is written beside the packages.
  publish: null,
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
  },

  nsis: {
    artifactName: "Lorahworld-${version}-windows-${arch}-setup.${ext}",
  },

  mac: {
    target: ["dmg", "zip"],
    category: "public.app-category.role-playing-games",
    artifactName: "Lorahworld-${version}-macos-${arch}.${ext}",
  },
};
