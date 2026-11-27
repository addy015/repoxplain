import axios from "axios";

const API_BASE = import.meta.env.VITE_API_URL || "";
const CACHE_PREFIX = "repoxplain:v1:";

function cacheKey({ owner, repo, branch, filePath }) {
  return `${CACHE_PREFIX}${owner}/${repo}@${branch || "HEAD"}:${filePath}`;
}

export function getCachedExplanation(params) {
  try {
    const raw = sessionStorage.getItem(cacheKey(params));
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export function setCachedExplanation(params, data) {
  try {
    sessionStorage.setItem(cacheKey(params), JSON.stringify(data));
  } catch {
    // Ignore storage quota errors
  }
}

function extractApiError(error, fallback) {
  return error?.response?.data?.message || error?.response?.data?.error || error?.message || fallback;
}

export async function fetchRepoTree(repoUrl) {
  try {
    const { data } = await axios.post(`${API_BASE}/api/analyze`, { repoUrl });
    return data;
  } catch (error) {
    throw new Error(extractApiError(error, "Failed to fetch repository file tree."));
  }
}

export async function fetchFileExplanation({ owner, repo, branch, filePath }) {
  const cached = getCachedExplanation({ owner, repo, branch, filePath });
  if (cached) {
    return cached;
  }

  try {
    const { data } = await axios.post(`${API_BASE}/api/explain`, {
      owner,
      repo,
      branch,
      filePath,
    });
    setCachedExplanation({ owner, repo, branch, filePath }, data);
    return data;
  } catch (error) {
    throw new Error(extractApiError(error, "Failed to generate file explanation."));
  }
}
