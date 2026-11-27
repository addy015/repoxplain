export const MAX_EXPLAIN_BYTES = 50 * 1024;

export const IGNORED_DIRS = new Set([
  ".git",
  "node_modules",
  ".venv",
  "venv",
  "dist",
  "build",
  ".next",
  ".nuxt",
  ".turbo",
  ".cache",
  "coverage",
  "__pycache__",
]);

const LOCKFILE_NAMES = new Set([
  "package-lock.json",
  "yarn.lock",
  "pnpm-lock.yaml",
  "bun.lockb",
  "bun.lock",
  "composer.lock",
  "gemfile.lock",
  "cargo.lock",
  "poetry.lock",
  "uv.lock",
  "pipfile.lock",
  "podfile.lock",
]);

const BINARY_EXTENSIONS = new Set([
  ".png",
  ".jpg",
  ".jpeg",
  ".gif",
  ".webp",
  ".ico",
  ".bmp",
  ".avif",
  ".tiff",
  ".mp4",
  ".webm",
  ".mov",
  ".avi",
  ".mp3",
  ".wav",
  ".ogg",
  ".flac",
  ".pdf",
  ".zip",
  ".tar",
  ".gz",
  ".tgz",
  ".7z",
  ".rar",
  ".woff",
  ".woff2",
  ".ttf",
  ".eot",
  ".otf",
  ".exe",
  ".dll",
  ".so",
  ".dylib",
  ".bin",
  ".pyc",
  ".pyo",
  ".class",
  ".jar",
  ".war",
  ".wasm",
  ".sqlite",
  ".sqlite3",
  ".db",
  ".DS_Store",
]);

/**
 * Returns true if any segment of a tree path belongs to an ignored build/VCS directory.
 *
 * @param {string} treePath
 * @returns {boolean}
 */
export function isIgnoredTreePath(treePath) {
  return treePath.split("/").some((part) => IGNORED_DIRS.has(part));
}

/**
 * Returns a skip reason (`"lockfile"` | `"binary"`) when a file should not be explained by AI,
 * or `null` when the file is eligible for explanation.
 *
 * @param {string} filePath
 * @returns {"lockfile" | "binary" | null}
 */
export function getSkipReason(filePath) {
  const fileName = (filePath.split("/").pop() || "").toLowerCase();
  if (LOCKFILE_NAMES.has(fileName)) {
    return "lockfile";
  }

  const dotIdx = fileName.lastIndexOf(".");
  if (dotIdx !== -1) {
    const ext = fileName.slice(dotIdx);
    if (BINARY_EXTENSIONS.has(ext)) {
      return "binary";
    }
  }

  return null;
}
