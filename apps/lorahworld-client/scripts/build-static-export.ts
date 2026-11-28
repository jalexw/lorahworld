// build-static-export.ts
//
// `bun run build:static`: builds the client as plain files in `out/` — no
// Next server behind them — for a host that serves them itself (the desktop
// app, apps/lorahworld-desktop).
//
// An export cannot hold everything the site does (route handlers answering
// POSTs), and a packaged game does not need all of it (the wiki, the PWA's
// pieces), so the build runs on a pruned COPY of the source in
// `.static-export/`, never on the working tree:
//
//   1. write the auth pages (`auth-codegen`, as every build does);
//   2. copy the source, leaving out what the plan prunes
//      (src/lib/static-export/static-export-plan.ts) and the unit tests;
//   3. `next build` the copy with LORAHWORLD_STATIC_EXPORT=true
//      (next.config.ts switches to `output: "export"`);
//   4. write the manifest the host reads (`@lorahworld/common/StaticExport`)
//      and move the result to `out/`.
//
// The copy sits inside the client app so its imports resolve through the
// app's own node_modules. Environment: the same variables as `bun run build`
// (SCHEMAVAULTS_CLIENT_APP_ID, DEFAULT_GAME_SERVER_URL, optionally SITE_URL
// and SCHEMAVAULTS_AUTH_SERVER_URL), read here at build time — the pages are
// rendered once, so they cannot be reconfigured where they are deployed.
// LORAHWORLD_STATIC_EXPORT_KEEP brings a keepable pruned path back.

import { existsSync } from "node:fs";
import { cp, mkdir, readFile, rename, rm, writeFile } from "node:fs/promises";
import path from "node:path";
import {
  getAppEnvironment,
  getAuthServerUrl,
  getSchemavaultsClientApplicationId,
} from "@schemavaults/auth-server-sdk";
import { STATIC_EXPORT_MANIFEST_FILE } from "@lorahworld/common/StaticExport";
import {
  isPathInStaticExportSource,
  parseStaticExportKeep,
  resolveStaticExportPrunedPaths,
  type StaticExportPrunedPath,
} from "../src/lib/static-export/static-export-plan";
import { buildStaticExportManifest } from "../src/lib/static-export/static-export-manifest";

const CLIENT_ROOT: string = path.resolve(import.meta.dirname, "..");
const STAGING_DIRECTORY: string = path.join(CLIENT_ROOT, ".static-export");
const OUTPUT_DIRECTORY: string = path.join(CLIENT_ROOT, "out");

/** What the copy is made of: the source, and the files `next build` reads beside it. */
const STAGED_ENTRIES: readonly string[] = [
  "src",
  "public",
  "package.json",
  "next.config.ts",
  "tsconfig.json",
  "postcss.config.cjs",
  "tailwind.config.ts",
];

/**
 * The auth session route paths the generated auth provider calls
 * (`AUTH_SESSION_ROUTE_PATHS` of the auth client SDK, where `auth-codegen`
 * writes the route handlers the export leaves out).
 */
const AUTH_SESSION_ROUTES = {
  token: "/auth/session/token",
  whoami: "/auth/session/whoami",
  logout: "/auth/session/logout",
} as const;

async function run(command: string[], cwd: string, env: Record<string, string>): Promise<void> {
  console.log(`[static-export] $ ${command.join(" ")}`);
  const child = Bun.spawn(command, {
    cwd,
    env: { ...process.env, ...env },
    stdio: ["ignore", "inherit", "inherit"],
  });
  const exitCode: number = await child.exited;
  if (exitCode !== 0) {
    throw new Error(`'${command.join(" ")}' exited with code ${exitCode}`);
  }
}

/** Copies the source into the staging directory, without what the plan prunes. */
async function stageSource(pruned: readonly StaticExportPrunedPath[]): Promise<void> {
  await rm(STAGING_DIRECTORY, { recursive: true, force: true });
  await mkdir(STAGING_DIRECTORY, { recursive: true });
  for (const entry of STAGED_ENTRIES) {
    await cp(path.join(CLIENT_ROOT, entry), path.join(STAGING_DIRECTORY, entry), {
      recursive: true,
      filter: (source: string): boolean =>
        isPathInStaticExportSource(
          path.relative(CLIENT_ROOT, source).split(path.sep).join("/"),
          pruned,
        ),
    });
  }
}

const kept: string[] = parseStaticExportKeep(process.env.LORAHWORLD_STATIC_EXPORT_KEEP);
const pruned: StaticExportPrunedPath[] = resolveStaticExportPrunedPaths(kept);
const environment: string = process.env.SCHEMAVAULTS_APP_ENVIRONMENT ?? "production";
const buildId: string =
  process.env.LORAHWORLD_BUILD_ID ?? process.env.GITHUB_SHA ?? Date.now().toString(36);
const buildEnvironment: Record<string, string> = {
  LORAHWORLD_STATIC_EXPORT: "true",
  LORAHWORLD_STATIC_EXPORT_KEEP: kept.join(","),
  LORAHWORLD_BUILD_ID: buildId,
  SCHEMAVAULTS_APP_ENVIRONMENT: environment,
};

// The manifest first: a missing or malformed setting should fail before the
// minutes of build, not after
Object.assign(process.env, buildEnvironment);
const clientPackage = JSON.parse(
  await readFile(path.join(CLIENT_ROOT, "package.json"), "utf8"),
) as { version: string };
const manifest = buildStaticExportManifest({
  clientVersion: clientPackage.version,
  buildId,
  siteUrl: process.env.SITE_URL,
  clientAppId: getSchemavaultsClientApplicationId(),
  environment: getAppEnvironment(),
  authServerUrl: getAuthServerUrl(getAppEnvironment()),
  sessionRoutes: AUTH_SESSION_ROUTES,
});

await run(["bun", "run", "auth-codegen"], CLIENT_ROOT, {});

for (const entry of pruned) {
  if (!existsSync(path.join(CLIENT_ROOT, entry.path))) {
    throw new Error(
      `The static export plan prunes '${entry.path}', which does not exist: update src/lib/static-export/static-export-plan.ts.`,
    );
  }
}
console.log(
  `[static-export] Staging the source in ${path.relative(CLIENT_ROOT, STAGING_DIRECTORY)}/ without:\n` +
    pruned.map((entry) => `  - ${entry.path}`).join("\n") +
    (kept.length > 0 ? `\n[static-export] Kept after all: ${kept.join(", ")}` : ""),
);
await stageSource(pruned);

await run(["bunx", "next", "build"], STAGING_DIRECTORY, buildEnvironment);

const stagedOutput: string = path.join(STAGING_DIRECTORY, "out");
await writeFile(
  path.join(stagedOutput, STATIC_EXPORT_MANIFEST_FILE),
  `${JSON.stringify(manifest, null, 2)}\n`,
);
await rm(OUTPUT_DIRECTORY, { recursive: true, force: true });
await rename(stagedOutput, OUTPUT_DIRECTORY);
// The copy has served its purpose; `out/` is the build
await rm(STAGING_DIRECTORY, { recursive: true, force: true });

console.log(
  `[static-export] Wrote ${path.relative(process.cwd(), OUTPUT_DIRECTORY) || "out"}/ ` +
    `(client ${manifest.client_version}, build ${manifest.build_id}), to be served under ${manifest.site_origin}.`,
);
