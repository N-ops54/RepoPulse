import { Router } from "express";

import {
    login,
    logout,
    getCurrentUser,
    changePassword
} from "../controllers/userAuthController.js";

import {
    getPinStatus,
    setupPin,
    loginWithPin,
    forgetPin
} from "../controllers/pinAuthController.js";

const router = Router();

router.post("/login", login);
router.post("/logout", logout);
router.get("/me", getCurrentUser);
router.patch("/change-password", changePassword);

// PIN login (per device)
router.get("/pin/status", getPinStatus);
router.post("/pin/setup", setupPin);
router.post("/pin/login", loginWithPin);
router.post("/pin/forget", forgetPin);

export default router;