// post-comment.ts
//
// Upserts a single "game screenshots" comment on a pull request. The
// screenshots themselves are committed to a dedicated screenshots branch by
// the pr-screenshots workflow; this script embeds them via
// raw.githubusercontent.com URLs pinned to that branch's commit sha, so the
// comment keeps rendering the exact images captured for each push.
//
// Zero-dependency (Bun fetch + the GitHub REST API), mirroring the style of
// apps/lorahworld-deploy-webhook.
//
// Environment:
//   GITHUB_TOKEN            (required; needs pull-requests: write)
//   GITHUB_REPOSITORY       (required; "owner/repo")
//   PR_NUMBER               (required)
//   SCREENSHOTS_COMMIT_SHA  (required; commit on the screenshots branch)
//   SCREENSHOTS_PATH        (required; directory inside that commit, e.g. "pr-12")
//   PR_HEAD_SHA             (required; the PR commit the screenshots were built from)
//   WORKFLOW_RUN_URL        (optional; linked in the comment footer)
//   DRY_RUN                 (optional; "true" prints the comment body instead
//                            of calling the GitHub API — GITHUB_TOKEN unused)

import { SCREENS } from "./screens";

const COMMENT_MARKER = "<!-- lorahworld-pr-screenshot-bot -->" as const;
const API_VERSION = "2022-11-28" as const;
const DRY_RUN: boolean = process.env.DRY_RUN === "true";

function requireEnv(name: string): string {
  const value = process.env[name];
  if (typeof value !== "string" || value.length === 0) {
    throw new Error(`Missing required environment variable '${name}'`);
  }
  return value;
}

const token: string = DRY_RUN ? "" : requireEnv("GITHUB_TOKEN");
const repository: string = requireEnv("GITHUB_REPOSITORY");
const prNumber: string = requireEnv("PR_NUMBER");
const screenshotsCommitSha: string = requireEnv("SCREENSHOTS_COMMIT_SHA");
const screenshotsPath: string = requireEnv("SCREENSHOTS_PATH");
const prHeadSha: string = requireEnv("PR_HEAD_SHA");
const workflowRunUrl: string | undefined = process.env.WORKFLOW_RUN_URL;

async function github(
  method: "GET" | "POST" | "PATCH",
  path: string,
  body?: unknown,
): Promise<Response> {
  const res = await fetch(`https://api.github.com${path}`, {
    method,
    headers: {
      Accept: "application/vnd.github+json",
      Authorization: `Bearer ${token}`,
      "X-GitHub-Api-Version": API_VERSION,
      "User-Agent": "lorahworld-pr-screenshot-bot",
      ...(body !== undefined ? { "Content-Type": "application/json" } : {}),
    },
    ...(body !== undefined ? { body: JSON.stringify(body) } : {}),
  });
  if (!res.ok) {
    const text = await res.text().catch((): string => "<unreadable body>");
    throw new Error(
      `GitHub API ${method} ${path} failed: HTTP ${res.status} — ${text.slice(0, 500)}`,
    );
  }
  return res;
}

function rawImageUrl(screenId: string): string {
  return `https://raw.githubusercontent.com/${repository}/${screenshotsCommitSha}/${screenshotsPath}/${screenId}.png`;
}

function buildCommentBody(): string {
  const sections: string[] = SCREENS.map((screen): string =>
    [
      `### ${screen.title}`,
      "",
      screen.description,
      "",
      `![${screen.title}](${rawImageUrl(screen.id)})`,
      "",
    ].join("\n"),
  );

  return [
    COMMENT_MARKER,
    "## 📸 Lorahworld game screenshots",
    "",
    `Captured from this pull request's code at ${prHeadSha} by the ` +
      "[pr-screenshots workflow]" +
      `(https://github.com/${repository}/blob/${prHeadSha}/.github/workflows/pr-screenshots.yml).` +
      " This comment is updated in place on every push.",
    "",
    ...sections,
    "",
    "---",
    workflowRunUrl
      ? `_Automated comment — [workflow run](${workflowRunUrl})._`
      : "_Automated comment._",
  ].join("\n");
}

interface IssueComment {
  id: number;
  body?: string;
}

/** Find the bot's previous comment (marker match) so it can be edited in place. */
async function findExistingCommentId(): Promise<number | null> {
  for (let pageNumber = 1; pageNumber <= 10; pageNumber++) {
    const res = await github(
      "GET",
      `/repos/${repository}/issues/${prNumber}/comments?per_page=100&page=${pageNumber}`,
    );
    const comments = (await res.json()) as IssueComment[];
    for (const comment of comments) {
      if (comment.body?.includes(COMMENT_MARKER)) {
        return comment.id;
      }
    }
    if (comments.length < 100) {
      break;
    }
  }
  return null;
}

async function main(): Promise<void> {
  const body: string = buildCommentBody();

  if (DRY_RUN) {
    console.log("[post-comment] DRY_RUN — comment body follows:\n");
    console.log(body);
    return;
  }

  const existingId: number | null = await findExistingCommentId();

  if (existingId !== null) {
    await github("PATCH", `/repos/${repository}/issues/comments/${existingId}`, {
      body,
    });
    console.log(
      `[post-comment] updated existing comment ${existingId} on PR #${prNumber}`,
    );
  } else {
    await github("POST", `/repos/${repository}/issues/${prNumber}/comments`, {
      body,
    });
    console.log(`[post-comment] created new comment on PR #${prNumber}`);
  }
}

await main();
