
import { Router } from "express";

import {
    startGitHubLogin,
    githubCallback,
    getGitHubSession,
    logoutGitHub,
} from "../controllers/authController.js";

const router = Router();

router.get("/github", startGitHubLogin);
router.get("/github/callback", githubCallback);
router.get("/me", getGitHubSession);
router.post("/logout", logoutGitHub);

export default router;
