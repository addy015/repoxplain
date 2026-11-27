import express from "express";
import { analyzeRepo } from "../controllers/analyze.controller.js";
import { explainFile } from "../controllers/explain.controller.js";

const router = express.Router();

router.get("/health", (_req, res) => res.status(200).json({ status: "ok" }));
router.post("/analyze", analyzeRepo);
router.post("/explain", explainFile);

export default router;
