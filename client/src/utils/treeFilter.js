/**
 * Filters a nested File Tree by matching file or full path substrings (case-insensitive).
 * Directories are retained if their name matches or any descendant matches.
 */
export function filterTree(nodes, rawQuery, parentPath = "") {
  const query = rawQuery.trim().toLowerCase();
  if (!query) return nodes;

  const result = [];
  for (const node of nodes) {
    const fullPath = parentPath ? `${parentPath}/${node.name}` : node.name;
    const selfMatch = fullPath.toLowerCase().includes(query);

    if (node.type === "dir") {
      const children = node.children ? filterTree(node.children, query, fullPath) : [];
      if (children.length > 0 || selfMatch) {
        result.push({
          ...node,
          children: children.length > 0 ? children : node.children || [],
        });
      }
    } else if (selfMatch) {
      result.push(node);
    }
  }

  return result;
}

export function formatBytes(bytes) {
  if (typeof bytes !== "number" || Number.isNaN(bytes)) return null;
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}
