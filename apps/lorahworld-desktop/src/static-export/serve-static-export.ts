// serve-static-export.ts
//
// Answers a request for a path of the app with the static export's file —
// the part of a web server the export needs, without the server.

import { readFile, stat } from "node:fs/promises";
import path from "node:path";
import { contentTypeOf, isHtmlFile } from "./content-types";
import { NOT_FOUND_PAGE, resolveStaticFileCandidates } from "./resolve-static-file";

export interface StaticExportServerOptions {
  /** The export's root directory (where its index.html is). */
  root: string;
  /** The Content-Security-Policy sent with every page. */
  contentSecurityPolicy: string;
}

export type StaticExportServer = (pathname: string, method: string) => Promise<Response>;

/** Headers every answer carries. */
function baseHeaders(): Headers {
  return new Headers({
    "X-Content-Type-Options": "nosniff",
    "Referrer-Policy": "strict-origin-when-cross-origin",
  });
}

async function isFile(filePath: string): Promise<boolean> {
  try {
    return (await stat(filePath)).isFile();
  } catch {
    return false;
  }
}

export function createStaticExportServer({
  root,
  contentSecurityPolicy,
}: StaticExportServerOptions): StaticExportServer {
  const resolvedRoot: string = path.resolve(root);

  /** The absolute path of a candidate, or null if it would sit outside the root. */
  function locate(candidate: string): string | null {
    const filePath: string = path.resolve(resolvedRoot, candidate);
    return filePath.startsWith(resolvedRoot + path.sep) ? filePath : null;
  }

  async function respondWithFile(
    candidate: string,
    filePath: string,
    status: number,
    method: string,
  ): Promise<Response> {
    const headers: Headers = baseHeaders();
    headers.set("Content-Type", contentTypeOf(candidate));
    if (isHtmlFile(candidate)) {
      headers.set("Content-Security-Policy", contentSecurityPolicy);
    }
    // Next names its build assets by their content; everything else may
    // change between two versions of the app under the same name.
    headers.set(
      "Cache-Control",
      candidate.startsWith("_next/static/") ? "public, max-age=31536000, immutable" : "no-cache",
    );
    const body: Buffer = await readFile(filePath);
    headers.set("Content-Length", String(body.byteLength));
    return new Response(method === "HEAD" ? null : new Uint8Array(body), { status, headers });
  }

  return async function serveStaticExport(pathname: string, method: string): Promise<Response> {
    if (method !== "GET" && method !== "HEAD") {
      const headers: Headers = baseHeaders();
      headers.set("Allow", "GET, HEAD");
      return new Response(null, { status: 405, headers });
    }
    for (const candidate of resolveStaticFileCandidates(pathname)) {
      const filePath: string | null = locate(candidate);
      if (filePath !== null && (await isFile(filePath))) {
        return await respondWithFile(candidate, filePath, 200, method);
      }
    }
    const notFoundPage: string | null = locate(NOT_FOUND_PAGE);
    if (notFoundPage !== null && (await isFile(notFoundPage))) {
      return await respondWithFile(NOT_FOUND_PAGE, notFoundPage, 404, method);
    }
    return new Response(method === "HEAD" ? null : "Not found", {
      status: 404,
      headers: baseHeaders(),
    });
  };
}
