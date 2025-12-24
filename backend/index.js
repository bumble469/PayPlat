import express from "express";
import dotenv from "dotenv";
import cors from "cors"
import cookieParser from "cookie-parser";
import authRoutes from "./routes/authRoutes.js";
import transactionRoutes from "./routes/transactionRoutes.js";

dotenv.config();
const allowed_origins = process.env.ALLOWED_ORIGINS ? process.env.ALLOWED_ORIGINS.split(",") : [];

const app = express();
app.use(express.json())
app.use(cookieParser());
app.use(cors({
    origin: allowed_origins,
    credentials: true
}))

app.use("/", authRoutes);
app.use("/api", transactionRoutes);

const port = process.env.PORT || 3000;

app.get("/health", (req, res) => {
    res.json({ status: "ok", port: port, pid: process.pid})
});

app.listen(port, () => {
    console.log(`Server running on http://localhost:${port}`)
})