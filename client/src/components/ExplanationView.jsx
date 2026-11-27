import { ExternalLink, RefreshCw, AlertCircle, FileCode2, X } from "lucide-react";
import { formatBytes } from "../utils/treeFilter";

const ExplanationView = ({
  owner,
  repo,
  branch,
  selectedFile,
  explanation,
  loading,
  error,
  onRetry,
  onClose,
}) => {
  if (!selectedFile) {
    return (
      <div className="flex flex-col items-center justify-center text-center py-14 px-6 border border-white/10 rounded-lg bg-[#111111]">
        <FileCode2 size={20} className="text-neutral-500 mb-3" />
        <p className="text-sm text-neutral-300 font-medium">No file selected</p>
        <p className="text-xs text-neutral-500 mt-1 max-w-xs">
          Select any source or config file in the tree to generate a plain-English explanation.
        </p>
      </div>
    );
  }

  const githubFileUrl = `https://github.com/${owner}/${repo}/blob/${encodeURIComponent(
    branch || "HEAD"
  )}/${selectedFile.filePath.split("/").map(encodeURIComponent).join("/")}`;
  const formattedSize = formatBytes(selectedFile.size);

  return (
    <div className="border border-white/10 rounded-lg bg-[#111111] overflow-hidden">
      {/* Header */}
      <div className="flex items-start justify-between gap-3 px-4 py-3 border-b border-white/10 bg-[#141414]">
        <div className="min-w-0 flex-1">
          <p className="font-mono text-xs text-neutral-100 break-all leading-relaxed">
            {selectedFile.filePath}
          </p>
          <div className="flex items-center gap-3 mt-1 text-[11px] text-neutral-500">
            {formattedSize && <span>{formattedSize}</span>}
            {explanation?.model && (
              <span className="font-mono text-neutral-400">{explanation.model}</span>
            )}
            {explanation?.truncated && (
              <span className="text-amber-400/90">Truncated at 50 KB</span>
            )}
          </div>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <a
            href={githubFileUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded border border-white/10 hover:border-white/25 text-xs text-neutral-300 hover:text-white transition-colors"
            title="Open file on GitHub"
          >
            <span>GitHub</span>
            <ExternalLink size={12} />
          </a>
          {onClose && (
            <button
              type="button"
              onClick={onClose}
              aria-label="Close explanation"
              className="p-1.5 rounded border border-white/10 hover:border-white/25 text-neutral-400 hover:text-white transition-colors cursor-pointer"
            >
              <X size={14} />
            </button>
          )}
        </div>
      </div>

      {/* Body */}
      <div className="p-4">
        {loading ? (
          <div className="space-y-3 animate-pulse" aria-busy="true" aria-label="Generating explanation">
            <div className="h-3.5 bg-white/10 rounded w-11/12" />
            <div className="h-3.5 bg-white/10 rounded w-full" />
            <div className="h-3.5 bg-white/10 rounded w-4/5" />
            <div className="pt-2 space-y-2">
              <div className="h-3 bg-white/5 rounded w-5/6" />
              <div className="h-3 bg-white/5 rounded w-3/4" />
            </div>
          </div>
        ) : error ? (
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-3 rounded border border-red-500/25 bg-red-950/20 text-red-300 text-xs">
            <div className="flex items-start gap-2">
              <AlertCircle size={15} className="shrink-0 mt-0.5 text-red-400" />
              <span>{error}</span>
            </div>
            <button
              type="button"
              onClick={onRetry}
              className="inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded border border-red-500/30 hover:bg-red-500/15 text-red-200 font-medium shrink-0 cursor-pointer transition-colors"
            >
              <RefreshCw size={12} />
              <span>Retry</span>
            </button>
          </div>
        ) : explanation ? (
          <div className="space-y-4">
            <p className="text-sm text-neutral-200 leading-relaxed">{explanation.summary}</p>
            {explanation.bullets?.length > 0 && (
              <div className="pt-3 border-t border-white/10">
                <p className="text-[11px] font-mono uppercase tracking-wider text-neutral-500 mb-2">
                  Role & Connections
                </p>
                <ul className="space-y-2">
                  {explanation.bullets.map((bullet, idx) => (
                    <li
                      key={idx}
                      className="flex items-start gap-2.5 text-xs sm:text-sm text-neutral-300 leading-relaxed"
                    >
                      <span className="mt-2 w-1 h-1 rounded-full bg-emerald-400 shrink-0" />
                      <span>{bullet}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        ) : null}
      </div>
    </div>
  );
};

export default ExplanationView;
