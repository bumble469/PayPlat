import { deposit, transfer, getAccountDetails, getMyTransactions } from "../controllers/transactionController.js";
import { Router } from "express";
import { accessTokenMiddleware, csrfTokenMiddleware } from "../middlewares/authMiddleware.js";
import rateLimit from "express-rate-limit";

const router = Router();

const depositLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    max: 10,
    message: "Too many deposit attempts, please try later!"
});

const transferLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    max: 5,
    message: "Too many transfer attempts, please try later!"
});

const accountLimiter = rateLimit({
    windowMs: 1 * 60 * 1000,
    max: 60,
    message: "Too many account requests!"
});

const transactionsLimiter = rateLimit({
    windowMs: 1 * 60 * 1000,
    max: 30,
    message: "Too many transaction requests!"
});

router.post('/transaction/deposit', depositLimiter, accessTokenMiddleware, csrfTokenMiddleware, deposit);
router.post('/transaction/transfer', transferLimiter, accessTokenMiddleware, csrfTokenMiddleware, transfer);
router.get('/myaccount', accountLimiter, accessTokenMiddleware, getAccountDetails);
router.get("/mytransactions", transactionsLimiter, accessTokenMiddleware, getMyTransactions);


export default router;