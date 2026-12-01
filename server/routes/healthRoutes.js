
import express from "express";
import { getHealthDashboard } from "../controllers/healthController.js";
import { requireGitHubAuth } from "../middleware/authMiddleware.js";

const router = express.Router();

router.get("/:owner/:repository", requireGitHubAuth, getHealthDashboard);

export default router;
