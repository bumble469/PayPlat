import {
    googleLogin,
    googleCallback,
    signup,
    standardLogin,
    refresh,
    logout,
    me
} from "../controllers/authController.js";

import { Router } from "express";
import { accessTokenMiddleware, csrfTokenMiddleware } from "../middlewares/authMiddleware.js";
import rateLimit from "express-rate-limit";

const router = Router();

const signupLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    max: 5,
    message: "Too many signup attempts, please try again later!"
});

const loginLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    max: 5,
    message: "Too many login attempts, try later!"
});

const refreshLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    max: 10,
    message: "Too many refresh attempts!"
});

const meLimiter = rateLimit({
    windowMs: 1 * 60 * 1000,
    max: 20,
    message: "Too many data requests!"
});

const logoutLimiter = rateLimit({
    windowMs: 5 * 60 * 1000,
    max: 20,
    message: "Too many logout attempts!"
});

router.get("/auth/google", loginLimiter, googleLogin);
router.get("/auth/google/callback", loginLimiter, googleCallback);

router.post("/api/auth/signup", signupLimiter, signup);
router.post("/api/auth/login", loginLimiter, standardLogin);
router.post("/api/auth/refresh", refreshLimiter, refresh);

router.get("/api/auth/me", meLimiter, accessTokenMiddleware, me);

router.post(
    "/api/auth/logout",
    logoutLimiter,
    accessTokenMiddleware,
    csrfTokenMiddleware,
    logout
);

export default router;
