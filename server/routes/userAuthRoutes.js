
import { Router } from "express";

import {
    login,
    logout,
    getCurrentUser
} from "../controllers/userAuthController.js";

const router = Router();

router.post("/login", login);
router.post("/logout", logout);
router.get("/me", getCurrentUser);

export default router;

