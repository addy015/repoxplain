import { generateExplanation } from "../services/ai.service.js";
import { getFileContent } from "../services/github.service.js";
import { HttpError, validateFilePath } from "../utils/repoUrl.js";

/**
 * POST /api/explain
 * Fetches a single text file from GitHub and returns an AI Explanation brief.
 */
export const explainFile = async (req, res, next) => {
  try {
    const owner = typeof req.body?.owner === "string" ? req.body.owner.trim() : "";
    const repo = typeof req.body?.repo === "string" ? req.body.repo.trim() : "";
    const branch = typeof req.body?.branch === "string" ? req.body.branch.trim() : undefined;

    if (!owner || !repo) {
      throw new HttpError(400, "owner and repo are required.");
    }

    const filePath = validateFilePath(req.body?.filePath);
    const { content, truncated } = await getFileContent(owner, repo, filePath, branch);
    const explanation = await generateExplanation({
      filePath,
      fileContent: content,
      truncated,
    });

    res.set("Cache-Control", "public, max-age=600, s-maxage=600");
    return res.status(200).json({
      filePath,
      branch: branch || null,
      truncated,
      ...explanation,
    });
  } catch (error) {
    return next(error);
  }
};
