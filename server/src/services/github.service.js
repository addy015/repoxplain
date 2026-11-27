import axios from "axios";
import { HttpError } from "../utils/repoUrl.js";
import { getSkipReason, isIgnoredTreePath, MAX_EXPLAIN_BYTES } from "../utils/fileFilter.js";

const githubClient = axios.create({
  baseURL: "https://api.github.com",
  timeout: 15000,
});

function buildHeaders(extra = {}) {
  const headers = {
    Accept: "application/vnd.github+json",
    "User-Agent": "RepoXplain",
    ...extra,
  };

  if (process.env.GITHUB_TOKEN) {
    headers.Authorization = `Bearer ${process.env.GITHUB_TOKEN}`;
  }

  return headers;
}

function mapGitHubError(error, notFoundMessage) {
  const status = error.response?.status;
  if (status === 404) {
    return new HttpError(404, notFoundMessage);
  }
  if (status === 403 || status === 429) {
    const remaining = error.response?.headers?.["x-ratelimit-remaining"];
    if (remaining === "0" || status === 429) {
      return new HttpError(429, "GitHub API rate limit reached. Try again later.");
    }
    return new HttpError(403, "Access denied by GitHub for this repository.");
  }
  if (status === 401) {
    return new HttpError(502, "GitHub API authentication failed on server.");
  }
  return new HttpError(status || 502, error.message || "Failed to reach GitHub API.");
}

function sortNodes(nodes) {
  nodes.sort((a, b) => {
    if (a.type !== b.type) return a.type === "dir" ? -1 : 1;
    return a.name.localeCompare(b.name);
  });
  for (const node of nodes) {
    if (node.children) sortNodes(node.children);
  }
  return nodes;
}

function buildTree(items) {
  const root = [];

  for (const item of items) {
    const parts = item.path.split("/");
    let currentLevel = root;

    for (let i = 0; i < parts.length; i++) {
      const part = parts[i];
      const isFile = i === parts.length - 1 && item.type === "blob";
      let existing = currentLevel.find((el) => el.name === part);

      if (!existing) {
        existing = isFile
          ? {
              name: part,
              type: "file",
              size: item.size ?? null,
              skipReason: getSkipReason(item.path),
            }
          : {
              name: part,
              type: "dir",
              children: [],
            };
        currentLevel.push(existing);
      }

      if (!isFile) {
        currentLevel = existing.children;
      }
    }
  }

  return sortNodes(root);
}

/**
 * Resolves a branch name when the submitted URL includes `/tree/...` or `/blob/...`.
 * Falls back to checking repository branches only when multiple path segments are present.
 */
async function resolveBranch(owner, repo, defaultBranch, refSegments) {
  if (!refSegments || refSegments.length === 0) {
    return defaultBranch;
  }
  if (refSegments.length === 1) {
    return refSegments[0];
  }

  try {
    const { data: branches } = await githubClient.get(`/repos/${owner}/${repo}/branches`, {
      headers: buildHeaders(),
      params: { per_page: 100 },
    });
    const joined = refSegments.join("/");
    const match = branches
      .map((b) => b.name)
      .sort((a, b) => b.length - a.length)
      .find((name) => joined === name || joined.startsWith(`${name}/`));
    return match || refSegments[0];
  } catch {
    return refSegments[0];
  }
}

/**
 * Fetches the filtered File Tree for a public GitHub Repository.
 *
 * @param {string} owner
 * @param {string} repo
 * @param {string[]} refSegments
 * @returns {Promise<{ owner: string, repo: string, branch: string, truncated: boolean, structure: Array }>}
 */
export async function getRepoStructure(owner, repo, refSegments = []) {
  try {
    const { data: repoMeta } = await githubClient.get(`/repos/${owner}/${repo}`, {
      headers: buildHeaders(),
    });

    if (repoMeta.private) {
      throw new HttpError(403, "Only public GitHub repositories are supported.");
    }

    const branch = await resolveBranch(owner, repo, repoMeta.default_branch, refSegments);
    const encodedBranch = encodeURIComponent(branch);
    const { data: treeData } = await githubClient.get(
      `/repos/${owner}/${repo}/git/trees/${encodedBranch}?recursive=1`,
      { headers: buildHeaders() }
    );

    const validItems = (treeData.tree || []).filter((item) => !isIgnoredTreePath(item.path));

    return {
      owner: repoMeta.owner?.login || owner,
      repo: repoMeta.name || repo,
      branch,
      truncated: Boolean(treeData.truncated),
      structure: buildTree(validItems),
    };
  } catch (error) {
    if (error instanceof HttpError) throw error;
    throw mapGitHubError(error, "Public repository or branch not found.");
  }
}

/**
 * Fetches raw UTF-8 text content for a single Repository file, enforcing binary and 50KB caps.
 *
 * @param {string} owner
 * @param {string} repo
 * @param {string} filePath
 * @param {string} [branch]
 * @returns {Promise<{ content: string, truncated: boolean }>}
 */
export async function getFileContent(owner, repo, filePath, branch) {
  const skipReason = getSkipReason(filePath);
  if (skipReason) {
    throw new HttpError(
      422,
      skipReason === "lockfile"
        ? "Lockfiles are skipped from AI explanation."
        : "Binary or media files cannot be explained."
    );
  }

  try {
    const encodedPath = filePath.split("/").map(encodeURIComponent).join("/");
    const response = await githubClient.get(`/repos/${owner}/${repo}/contents/${encodedPath}`, {
      headers: buildHeaders({ Accept: "application/vnd.github.v3.raw" }),
      params: branch ? { ref: branch } : undefined,
      responseType: "text",
      // Prevent axios from JSON.parse-ing .json files into [object Object]
      transformResponse: [(data) => data],
    });

    const raw = typeof response.data === "string" ? response.data : String(response.data ?? "");
    if (raw.includes("\u0000")) {
      throw new HttpError(422, "Binary file content cannot be explained.");
    }

    const truncated = raw.length > MAX_EXPLAIN_BYTES;
    const content = truncated ? raw.slice(0, MAX_EXPLAIN_BYTES) : raw;
    return { content, truncated };
  } catch (error) {
    if (error instanceof HttpError) throw error;
    throw mapGitHubError(error, "File not found in repository.");
  }
}
