
import { Router } from "express";

import {
    getCommitHistory,
} from "../controllers/activityController.js";

import {
    requireGitHubAuth,
} from "../middleware/authMiddleware.js";

const router = Router();

router.get(
    "/:owner/:repository/commits",
    requireGitHubAuth,
    getCommitHistory
);

export default router;
