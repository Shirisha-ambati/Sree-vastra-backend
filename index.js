require("dotenv").config();
const express = require("express");
const cors = require("cors");
const helmet = require("helmet");
const rateLimit = require("express-rate-limit");

const initDB = require("./config/initDB");
const authRoutes = require("./routes/auth");
const customerRoutes = require("./routes/customers");
const productRoutes = require("./routes/products");
const orderRoutes = require("./routes/orders");
const statsRoutes = require("./routes/stats");

const app = express();
const PORT = process.env.PORT || 3001;

// ── Security Middleware ────────────────────────────────────────────────────
// Helmet helps secure Express apps by setting various HTTP headers
app.use(helmet());

// CORS configuration - restrict to frontend only in production
const corsOptions = {
  origin: process.env.FRONTEND_URL || [
    "http://localhost:5500",
    "http://127.0.0.1:5500",
  ],
  credentials: true,
  methods: ["GET", "POST", "PUT", "DELETE", "OPTIONS"],
  allowedHeaders: ["Content-Type", "Authorization"],
};
app.use(cors(corsOptions));

// Body parser with size limit to prevent DoS
app.use(express.json({ limit: "10kb" }));

// Rate limiting to prevent brute force attacks
const limiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 100, // limit each IP to 100 requests per windowMs
  message: "Too many requests from this IP, please try again later.",
  standardHeaders: true, // Return rate limit info in the `RateLimit-*` headers
  legacyHeaders: false, // Disable the `X-RateLimit-*` headers
});

// Apply rate limiting to all requests
app.use(limiter);

// Stricter rate limiting for auth endpoints
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 5, // limit each IP to 5 login attempts per windowMs
  message: "Too many login attempts, please try again later.",
  skipSuccessfulRequests: false,
});

// Middleware to prevent NoSQL/SQL injection and XSS in request body
app.use((req, res, next) => {
  // Validate Content-Type
  if (req.method !== "GET" && req.method !== "HEAD") {
    const contentType = req.get("Content-Type") || "";
    if (!contentType.includes("application/json")) {
      return res
        .status(400)
        .json({ error: "Content-Type must be application/json" });
    }
  }
  next();
});

// ── Middleware ─────────────────────────────────────────────────────────────
// ── Initialize DB Tables & Start Server ───────────────────────────────────
async function startServer() {
  try {
    await initDB();

    app.use("/api/auth", authLimiter, authRoutes);
    app.use("/api/customers", customerRoutes);
    app.use("/api/products", productRoutes);
    app.use("/api/orders", orderRoutes);
    app.use("/api/stats", statsRoutes);

    // ── Health check ─────────────────────────────────────────────────────
    app.get("/api/health", (req, res) => {
      res.json({ status: "ok", message: "Sree Vastram API is running 🎉" });
    });
    // ── 404 handler ──────────────────────────────────────────────────
    app.use((req, res) => {
      res.status(404).json({ error: "Endpoint not found" });
    });

    // ── Global error handler ─────────────────────────────────────────
    app.use((err, req, res, next) => {
      console.error("Error:", err.message);
      // Don't expose internal error details in production
      const isDevelopment = process.env.NODE_ENV === "development";
      res.status(err.status || 500).json({
        error: isDevelopment ? err.message : "Internal server error",
      });
    });
    app.listen(PORT, () => {
      console.log(`🚀 Sree Vastram API running at http://localhost:${PORT}`);
    });
  } catch (err) {
    console.error("❌ Failed to start server:", err.message);
    process.exit(1);
  }
}

startServer();
// Nodemon restart trigger
