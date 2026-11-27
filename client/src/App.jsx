import { useMemo, useRef, useState } from "react";
import { GitBranch, Loader2, Search, X, ExternalLink, AlertTriangle } from "lucide-react";
import TreeNode from "./components/TreeNode";
import ExplanationView from "./components/ExplanationView";
import { fetchFileExplanation, fetchRepoTree } from "./utils/api";
import { filterTree } from "./utils/treeFilter";

const App = () => {
  const [repoUrl, setRepoUrl] = useState("");
  const [repoData, setRepoData] = useState(null);
  const [treeLoading, setTreeLoading] = useState(false);
  const [treeError, setTreeError] = useState("");
  const [fileQuery, setFileQuery] = useState("");

  const [selectedFile, setSelectedFile] = useState(null);
  const [explanation, setExplanation] = useState(null);
  const [explainLoading, setExplainLoading] = useState(false);
  const [explainError, setExplainError] = useState("");

  // Tracks latest requested file so stale async responses do not overwrite newer selections
  const activeExplainRef = useRef(0);

  const handleAnalyze = async (e) => {
    e.preventDefault();
    if (!repoUrl.trim()) return;

    setTreeLoading(true);
    setTreeError("");
    setRepoData(null);
    setFileQuery("");
    setSelectedFile(null);
    setExplanation(null);
    setExplainError("");
    activeExplainRef.current += 1;

    try {
      const data = await fetchRepoTree(repoUrl);
      setRepoData(data);
    } catch (err) {
      setTreeError(err.message);
    } finally {
      setTreeLoading(false);
    }
  };

  const loadExplanation = async (fileMeta, currentRepo = repoData) => {
    if (!currentRepo || !fileMeta) return;

    const requestId = ++activeExplainRef.current;
    setSelectedFile(fileMeta);
    setExplanation(null);
    setExplainError("");
    setExplainLoading(true);

    try {
      const result = await fetchFileExplanation({
        owner: currentRepo.owner,
        repo: currentRepo.repo,
        branch: currentRepo.branch,
        filePath: fileMeta.filePath,
      });

      if (activeExplainRef.current !== requestId) return;
      setExplanation(result);
    } catch (err) {
      if (activeExplainRef.current !== requestId) return;
      setExplainError(err.message);
    } finally {
      if (activeExplainRef.current === requestId) {
        setExplainLoading(false);
      }
    }
  };

  const handleSelectFile = (fileMeta) => {
    if (selectedFile?.filePath === fileMeta.filePath && (explanation || explainLoading)) {
      return;
    }
    loadExplanation(fileMeta);
  };

  const filteredStructure = useMemo(() => {
    if (!repoData?.structure) return [];
    return filterTree(repoData.structure, fileQuery);
  }, [repoData, fileQuery]);

  return (
    <div className="min-h-screen bg-[#0a0a0a] text-[#ededed]">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 py-6 sm:py-10">
        {/* Minimal Header + URL Bar */}
        <header className="mb-6">
          <div className="flex items-baseline justify-between gap-4 mb-4">
            <div>
              <h1 className="text-xl sm:text-2xl font-semibold tracking-tight text-white">
                RepoXplain
              </h1>
              <p className="text-xs sm:text-sm text-neutral-400 mt-0.5">
                Browse any public GitHub file tree and get plain-English file explanations.
              </p>
            </div>
          </div>

          <form onSubmit={handleAnalyze} className="flex flex-col sm:flex-row gap-2.5">
            <div className="flex-1 flex items-center bg-[#111111] border border-white/12 rounded-lg focus-within:border-emerald-500/60 transition-colors">
              <Search size={16} className="ml-3.5 text-neutral-500 shrink-0" />
              <input
                type="text"
                inputMode="url"
                placeholder="https://github.com/owner/repo"
                value={repoUrl}
                onChange={(e) => setRepoUrl(e.target.value)}
                aria-label="GitHub repository URL"
                className="w-full bg-transparent px-3 py-2.5 text-sm font-mono text-neutral-100 placeholder:text-neutral-600 outline-none"
              />
              {repoUrl && (
                <button
                  type="button"
                  onClick={() => setRepoUrl("")}
                  aria-label="Clear URL"
                  className="p-2 mr-1 text-neutral-500 hover:text-neutral-200 cursor-pointer"
                >
                  <X size={14} />
                </button>
              )}
            </div>

            <button
              type="submit"
              disabled={treeLoading || !repoUrl.trim()}
              className="px-5 py-2.5 rounded-lg bg-emerald-500 hover:bg-emerald-400 disabled:bg-neutral-800 disabled:text-neutral-500 text-neutral-950 font-medium text-sm flex items-center justify-center gap-2 transition-colors cursor-pointer disabled:cursor-not-allowed shrink-0"
            >
              {treeLoading ? (
                <>
                  <Loader2 size={15} className="animate-spin" />
                  <span>Loading...</span>
                </>
              ) : (
                <span>Load Tree</span>
              )}
            </button>
          </form>
        </header>

        {/* Repo Error */}
        {treeError && (
          <div className="mb-6 px-4 py-3 rounded-lg border border-red-500/25 bg-red-950/20 text-red-300 text-sm">
            {treeError}
          </div>
        )}

        {/* Workspace */}
        {repoData && (
          <main>
            {/* Repo metadata strip */}
            <div className="flex flex-wrap items-center justify-between gap-2 pb-3 mb-4 border-b border-white/10">
              <div className="flex items-center gap-2.5 min-w-0">
                <span className="font-mono text-sm font-medium text-white truncate">
                  {repoData.owner}/{repoData.repo}
                </span>
                {repoData.branch && (
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-white/5 border border-white/10 font-mono text-[11px] text-neutral-300">
                    <GitBranch size={11} className="text-neutral-400" />
                    {repoData.branch}
                  </span>
                )}
                {repoData.truncated && (
                  <span className="inline-flex items-center gap-1 text-[11px] text-amber-400/90">
                    <AlertTriangle size={12} />
                    Partial tree (GitHub limit)
                  </span>
                )}
              </div>

              <a
                href={`https://github.com/${repoData.owner}/${repoData.repo}`}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 text-xs text-neutral-400 hover:text-white transition-colors"
              >
                <span>Open on GitHub</span>
                <ExternalLink size={12} />
              </a>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.05fr)] gap-5 items-start">
              {/* Left Pane: File Tree */}
              <section className="border border-white/10 rounded-lg bg-[#111111] overflow-hidden">
                <div className="p-2.5 border-b border-white/10 flex items-center gap-2 bg-[#141414]">
                  <Search size={14} className="ml-1.5 text-neutral-500 shrink-0" />
                  <input
                    type="text"
                    value={fileQuery}
                    onChange={(e) => setFileQuery(e.target.value)}
                    placeholder="Filter files..."
                    aria-label="Filter files in tree"
                    className="w-full bg-transparent text-xs font-mono text-neutral-200 placeholder:text-neutral-600 outline-none py-1"
                  />
                  {fileQuery && (
                    <button
                      type="button"
                      onClick={() => setFileQuery("")}
                      aria-label="Clear filter"
                      className="p-1 text-neutral-500 hover:text-neutral-200 cursor-pointer"
                    >
                      <X size={13} />
                    </button>
                  )}
                </div>

                <div className="p-2 max-h-[72vh] overflow-y-auto">
                  {filteredStructure.length === 0 ? (
                    <p className="text-xs text-neutral-500 py-8 text-center">
                      {fileQuery ? "No matching files." : "Repository tree is empty."}
                    </p>
                  ) : (
                    <div className="flex flex-col gap-0.5">
                      {filteredStructure.map((node) => (
                        <TreeNode
                          key={node.name}
                          node={node}
                          parentPath=""
                          forceExpand={Boolean(fileQuery.trim())}
                          owner={repoData.owner}
                          repo={repoData.repo}
                          branch={repoData.branch}
                          selectedFile={selectedFile}
                          explanation={explanation}
                          explainLoading={explainLoading}
                          explainError={explainError}
                          onSelectFile={handleSelectFile}
                          onRetryExplain={() => loadExplanation(selectedFile)}
                          onClearSelection={() => setSelectedFile(null)}
                        />
                      ))}
                    </div>
                  )}
                </div>
              </section>

              {/* Right Pane (Desktop): Sticky Explanation */}
              <aside className="hidden lg:block sticky top-6">
                <ExplanationView
                  owner={repoData.owner}
                  repo={repoData.repo}
                  branch={repoData.branch}
                  selectedFile={selectedFile}
                  explanation={explanation}
                  loading={explainLoading}
                  error={explainError}
                  onRetry={() => loadExplanation(selectedFile)}
                />
              </aside>
            </div>
          </main>
        )}
      </div>
    </div>
  );
};

export default App;
