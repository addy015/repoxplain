import { getRepoStructure } from "../services/github.service.js";
import { parseGitHubUrl } from "../utils/repoUrl.js";

/**
 * POST /api/analyze
 * Parses a public GitHub URL and returns its filtered File Tree.
 */
export const analyzeRepo = async (req, res, next) => {
  try {
    const { owner, repo, refSegments } = parseGitHubUrl(req.body?.repoUrl);
    const result = await getRepoStructure(owner, repo, refSegments);

    res.set("Cache-Control", "public, max-age=300, s-maxage=300");
    return res.status(200).json(result);
  } catch (error) {
    return next(error);
  }
};
