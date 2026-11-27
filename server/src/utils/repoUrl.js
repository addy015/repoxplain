/**
 * Custom HTTP error carrying a status code for controller/middleware responses.
 */
export class HttpError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

const SLUG_RE = /^[A-Za-z0-9_.-]+$/;

/**
 * Parses a public GitHub repository URL into owner, repo, and optional branch/ref segments.
 * Supports root repo URLs, `.git` suffixes, `/tree/<branch...>` and `/blob/<branch...>`.
 *
 * @param {string} rawUrl
 * @returns {{ owner: string, repo: string, refSegments: string[] }}
 */
export function parseGitHubUrl(rawUrl) {
  if (typeof rawUrl !== "string" || !rawUrl.trim()) {
    throw new HttpError(400, "Repository URL is required.");
  }

  const trimmed = rawUrl.trim();
  const normalized = /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;

  let parsed;
  try {
    parsed = new URL(normalized);
  } catch {
    throw new HttpError(400, "Invalid GitHub repository URL.");
  }

  const host = parsed.hostname.toLowerCase();
  if (host !== "github.com" && host !== "www.github.com") {
    throw new HttpError(400, "Only github.com repository URLs are supported.");
  }

  const segments = parsed.pathname.split("/").filter(Boolean);
  if (segments.length < 2) {
    throw new HttpError(400, "URL must include owner and repository name.");
  }

  const owner = segments[0];
  const repo = segments[1].replace(/\.git$/i, "");

  if (!SLUG_RE.test(owner) || !SLUG_RE.test(repo) || repo === "." || repo === "..") {
    throw new HttpError(400, "Invalid repository owner or name.");
  }

  let refSegments = [];
  if ((segments[2] === "tree" || segments[2] === "blob") && segments.length >= 4) {
    refSegments = segments.slice(3).map((part) => decodeURIComponent(part));
  }

  return { owner, repo, refSegments };
}

/**
 * Validates and normalizes a repository-relative file path.
 *
 * @param {string} filePath
 * @returns {string}
 */
export function validateFilePath(filePath) {
  if (typeof filePath !== "string" || !filePath.trim()) {
    throw new HttpError(400, "filePath is required.");
  }

  const clean = filePath.trim().replace(/^\/+/, "");
  const parts = clean.split("/");
  if (parts.some((p) => !p || p === "." || p === "..")) {
    throw new HttpError(400, "Invalid filePath.");
  }

  return clean;
}
