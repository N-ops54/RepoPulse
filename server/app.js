
import "dotenv/config";

import express from "express";
import cors from "cors";
import helmet from "helmet";
import session from "express-session";

import pool from "./config/db.js";

// Existing routes
import authRoutes from "./routes/authRoutes.js";
import repositoryRoutes from "./routes/repositoryRoutes.js";
import activityRoutes from "./routes/activityRoutes.js";
import healthRoutes from "./routes/healthRoutes.js";

// New username/password authentication routes
import userAuthRoutes from "./routes/userAuthRoutes.js";

const app = express();

// Security headers
app.use(helmet());

// Allow requests from React frontend
app.use(
    cors({
        origin: process.env.CLIENT_ORIGIN || "http://localhost:5173",
        credentials: true,
    })
);

// Parse JSON request bodies
app.use(express.json());

// Session configuration
app.use(
    session({
        name: "repopulse.sid",
        secret: process.env.SESSION_SECRET,
        resave: false,
        saveUninitialized: false,
        cookie: {
            httpOnly: true,
            secure: false, // Local development only
            sameSite: "lax",
            maxAge: 24 * 60 * 60 * 1000,
        },
    })
);

// Root endpoint
app.get("/", (req, res) => {
    res.send("RepoPulse backend is running!");
});

// Health check
app.get("/api/health", (req, res) => {
    res.json({
        status: "ok",
        message: "RepoPulse API is running",
    });
});

// PostgreSQL database test
app.get("/api/db-test", async (req, res) => {
    try {
        const result = await pool.query(
            "SELECT current_database()"
        );

        res.json({
            success: true,
            database: result.rows[0].current_database,
        });
    } catch (error) {
        console.error("Database test error:", error.message);

        res.status(500).json({
            success: false,
            message: "Database connection failed",
        });
    }
});

// GitHub OAuth authentication routes
app.use("/auth", authRoutes);

// Username/password authentication routes
app.use("/api/auth", userAuthRoutes);

// GitHub repository routes
app.use("/api/repositories", repositoryRoutes);

// Repository activity routes
app.use("/api/activity", activityRoutes);

// Repository health scores
app.use("/api/health", healthRoutes);

// Handle unknown routes
app.use((req, res) => {
    res.status(404).json({
        message: "Route not found",
        path: req.originalUrl,
    });
});

export default app;
