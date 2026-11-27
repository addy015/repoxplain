import { GoogleGenAI, ThinkingLevel, Type } from "@google/genai";
import { HttpError } from "../utils/repoUrl.js";

const MODEL_CHAIN = [
  { model: "gemini-3.5-flash-lite", thinkingLevel: ThinkingLevel.MINIMAL },
  { model: "gemini-4-hydrogen", thinkingLevel: ThinkingLevel.LOW },
];

const EXPLANATION_SCHEMA = {
  type: Type.OBJECT,
  properties: {
    summary: {
      type: Type.STRING,
      description: "2-3 concise, plain-English sentences explaining what this file does and why it exists.",
    },
    bullets: {
      type: Type.ARRAY,
      items: { type: Type.STRING },
      description: "2-3 short bullet points covering key exports, inputs/outputs, or how it connects to other parts of the repo.",
    },
  },
  required: ["summary", "bullets"],
};

function isFallbackEligible(error) {
  const status = error?.status || error?.code;
  const msg = String(error?.message || "").toUpperCase();
  return (
    status === 429 ||
    status === 503 ||
    msg.includes("429") ||
    msg.includes("RESOURCE_EXHAUSTED") ||
    msg.includes("QUOTA") ||
    msg.includes("UNAVAILABLE")
  );
}

function buildPrompt(filePath, fileContent, truncated) {
  const truncationNote = truncated
    ? "\nNote: File exceeded 50KB and was truncated; explain only what is visible without guessing omitted code."
    : "";

  return [
    `File path: ${filePath}${truncationNote}`,
    fileContent ? `--- FILE CONTENT START ---\n${fileContent}\n--- FILE CONTENT END ---` : "(Empty file)",
    "Explain this file clearly for a developer exploring the repository for the first time.",
    "Keep language direct, concrete, and jargon-light. Base every statement strictly on the path and visible content.",
  ].join("\n\n");
}

/**
 * Generates a structured plain-English Explanation for a single Repository file
 * using Gemini's free-tier models with automatic 429 fallback.
 *
 * @param {{ filePath: string, fileContent: string, truncated: boolean }} params
 * @returns {Promise<{ summary: string, bullets: string[], model: string }>}
 */
export async function generateExplanation({ filePath, fileContent, truncated }) {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new HttpError(500, "GEMINI_API_KEY is not configured on the server.");
  }

  const ai = new GoogleGenAI({ apiKey });
  const contents = buildPrompt(filePath, fileContent, truncated);
  let lastError;

  for (let i = 0; i < MODEL_CHAIN.length; i++) {
    const { model, thinkingLevel } = MODEL_CHAIN[i];
    try {
      const response = await ai.models.generateContent({
        model,
        contents,
        config: {
          systemInstruction:
            "You explain source files concisely in plain English. Never invent symbols or behavior not visible in the provided content.",
          responseMimeType: "application/json",
          responseSchema: EXPLANATION_SCHEMA,
          thinkingConfig: { thinkingLevel },
        },
      });

      const parsed = JSON.parse(response.text || "{}");
      const summary = typeof parsed.summary === "string" ? parsed.summary.trim() : "";
      const bullets = Array.isArray(parsed.bullets)
        ? parsed.bullets.map((b) => String(b).trim()).filter(Boolean).slice(0, 4)
        : [];

      if (!summary) {
        throw new Error("Empty explanation returned by model.");
      }

      return { summary, bullets, model };
    } catch (error) {
      lastError = error;
      const hasNext = i < MODEL_CHAIN.length - 1;
      if (hasNext && isFallbackEligible(error)) {
        continue;
      }
      break;
    }
  }

  if (isFallbackEligible(lastError)) {
    throw new HttpError(429, "AI rate limit reached on free tier. Please wait a moment and retry.");
  }
  throw new HttpError(502, "Failed to generate file explanation.");
}
