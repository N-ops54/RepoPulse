
import { Router } from "express";

import {
    listRepositories,
    getReadme,
} from "../controllers/repositoryController.js";

import { requireGitHubAuth } from "../middleware/authMiddleware.js";

const router = Router();

router.get("/", requireGitHubAuth, listRepositories);

router.get(
    "/:owner/:repository/readme",
    requireGitHubAuth,
    getReadme
);

export default router;
