import { useState } from "react";
import { ChevronRight, ChevronDown, Folder, FolderOpen, FileText } from "lucide-react";
import ExplanationView from "./ExplanationView";

const TreeNode = ({
  node,
  parentPath = "",
  forceExpand = false,
  owner,
  repo,
  branch,
  selectedFile,
  explanation,
  explainLoading,
  explainError,
  onSelectFile,
  onRetryExplain,
  onClearSelection,
}) => {
  const [manualOpen, setManualOpen] = useState(false);

  const isDir = node.type === "dir";
  const filePath = parentPath ? `${parentPath}/${node.name}` : node.name;
  const open = forceExpand || manualOpen;
  const isSelected = !isDir && selectedFile?.filePath === filePath;
  const isSkipped = !isDir && Boolean(node.skipReason);

  const handleClick = () => {
    if (isDir) {
      setManualOpen((prev) => !prev);
      return;
    }
    if (isSkipped) return;
    onSelectFile({
      filePath,
      size: node.size ?? null,
    });
  };

  return (
    <div className="flex flex-col">
      <button
        type="button"
        onClick={handleClick}
        disabled={isSkipped}
        title={
          isSkipped
            ? node.skipReason === "lockfile"
              ? "Lockfile skipped"
              : "Binary or media file skipped"
            : filePath
        }
        className={`w-full flex items-center gap-2 px-2.5 py-2 min-h-[38px] rounded text-left transition-colors ${
          isSkipped
            ? "opacity-45 cursor-not-allowed text-neutral-500"
            : isSelected
            ? "bg-emerald-500/12 text-emerald-300 border border-emerald-500/30 cursor-pointer"
            : "hover:bg-white/6 text-neutral-300 border border-transparent cursor-pointer"
        }`}
      >
        <span className="w-4 h-4 flex items-center justify-center shrink-0 text-neutral-500">
          {isDir ? (
            open ? (
              <ChevronDown size={14} className="text-neutral-300" />
            ) : (
              <ChevronRight size={14} />
            )
          ) : null}
        </span>

        <span className="shrink-0">
          {isDir ? (
            open ? (
              <FolderOpen size={15} className="text-neutral-300" />
            ) : (
              <Folder size={15} className="text-neutral-400" />
            )
          ) : (
            <FileText
              size={14}
              className={isSelected ? "text-emerald-400" : "text-neutral-500"}
            />
          )}
        </span>

        <span className="flex-1 min-w-0 font-mono text-xs sm:text-[13px] truncate">
          {node.name}
        </span>

        {isSkipped ? (
          <span className="shrink-0 font-mono text-[10px] uppercase tracking-wider px-1.5 py-0.5 rounded bg-white/5 text-neutral-500">
            {node.skipReason === "lockfile" ? "lock" : "bin"}
          </span>
        ) : !isDir ? (
          <span
            className={`shrink-0 font-mono text-[11px] px-1.5 py-0.5 rounded ${
              isSelected
                ? "text-emerald-300 bg-emerald-500/15"
                : "text-neutral-500"
            }`}
          >
            {isSelected ? "open" : "explain"}
          </span>
        ) : null}
      </button>

      {/* Mobile inline explanation slot */}
      {isSelected && (
        <div className="lg:hidden mt-1.5 mb-2 ml-4">
          <ExplanationView
            owner={owner}
            repo={repo}
            branch={branch}
            selectedFile={selectedFile}
            explanation={explanation}
            loading={explainLoading}
            error={explainError}
            onRetry={onRetryExplain}
            onClose={onClearSelection}
          />
        </div>
      )}

      {/* Nested directory children */}
      {isDir && open && node.children?.length > 0 && (
        <div className="ml-3.5 pl-2.5 border-l border-white/10 mt-0.5 flex flex-col gap-0.5">
          {node.children.map((child) => (
            <TreeNode
              key={`${filePath}/${child.name}`}
              node={child}
              parentPath={filePath}
              forceExpand={forceExpand}
              owner={owner}
              repo={repo}
              branch={branch}
              selectedFile={selectedFile}
              explanation={explanation}
              explainLoading={explainLoading}
              explainError={explainError}
              onSelectFile={onSelectFile}
              onRetryExplain={onRetryExplain}
              onClearSelection={onClearSelection}
            />
          ))}
        </div>
      )}
    </div>
  );
};

export default TreeNode;
