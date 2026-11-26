
const express = require("express");
const cors = require("cors");
const mongoose = require("mongoose");
const helmet = require("helmet");
const { rateLimit } = require("express-rate-limit");
require("dotenv").config();

// ========================================
// 1. IMPORT ROUTES
// ========================================
const applicationRoutes = require("./routes/applicationRoutes");
const jobRoutes = require("./routes/jobRoutes");
const authRoutes = require("./routes/authRoutes");
const adminRoutes = require("./routes/adminRoutes");
const passwordResetRoutes = require("./routes/passwordResetRoutes");

// ========================================
// 2. IMPORT MIDDLEWARE
// ========================================
const authMiddleware = require("./middleware/authMiddleware");

// ========================================
// 3. INITIALIZE EXPRESS
// ========================================
const app = express();
const PORT = process.env.PORT || 5000;

// Trust Render's reverse proxy in production.
// Do not enable this blindly on arbitrary networks.
if (process.env.NODE_ENV === "production") {
  app.set("trust proxy", 1);
}

// ========================================
// 4. SECURITY HEADERS
// ========================================
app.use(helmet());

// ========================================
// 5. CORS CONFIGURATION
// ========================================
const allowedOrigins = (
  process.env.FRONTEND_URL || "http://localhost:5173"
)
  .split(",")
  .map((origin) => origin.trim())
  .filter(Boolean);

app.use(
  cors({
    origin: function (origin, callback) {
      // Allow requests without an Origin header
      // (e.g. server-to-server and health checks).
      if (!origin || allowedOrigins.includes(origin)) {
        return callback(null, true);
      }

      return callback(new Error("Origin not allowed by CORS"));
    },
    methods: ["GET", "POST", "PUT", "PATCH", "DELETE"],
    allowedHeaders: ["Content-Type", "Authorization"],
  })
);

// ========================================
// 6. RATE LIMITING
// ========================================

// General API protection
const apiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 300,
  standardHeaders: "draft-8",
  legacyHeaders: false,
  message: {
    success: false,
    message: "Too many requests. Please try again later.",
  },
});

// Strict protection for authentication endpoints
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 30,
  standardHeaders: "draft-8",
  legacyHeaders: false,
  message: {
    success: false,
    message: "Too many authentication attempts. Please try again later.",
  },
});

// Password reset protection
const passwordResetLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  standardHeaders: "draft-8",
  legacyHeaders: false,
  message: {
    success: false,
    message: "Too many password reset requests. Please try again later.",
  },
});

// ========================================
// 7. BODY PARSING
// ========================================

// Supports Base64 resume uploads.
// Base64 increases file size, so a 5 MB file
// can become approximately 6.7 MB.
app.use(express.json({ limit: "8mb" }));

app.use(
  express.urlencoded({
    extended: true,
    limit: "8mb",
  })
);

// ========================================
// 8. HOME ROUTE
// ========================================
app.get("/", (req, res) => {
  res.status(200).json({
    success: true,
    message: "CampusHire Backend is running!",
  });
});

// ========================================
// 9. HEALTH CHECK
// ========================================
app.get("/api/health", (req, res) => {
  const databaseConnected =
    mongoose.connection.readyState === 1;

  res.status(databaseConnected ? 200 : 503).json({
    success: databaseConnected,
    status: databaseConnected
      ? "Backend is healthy"
      : "Database unavailable",
    database: databaseConnected
      ? "connected"
      : "disconnected",
  });
});

// ========================================
// 10. API RATE LIMITER
// ========================================
app.use("/api", apiLimiter);

// ========================================
// 11. API ROUTES
// ========================================
app.use("/api/auth", authLimiter, authRoutes);

app.use("/api/jobs", jobRoutes);

app.use("/api/applications", applicationRoutes);

app.use("/api/admin", adminRoutes);

app.use(
  "/api/password-reset",
  passwordResetLimiter,
  passwordResetRoutes
);

// ========================================
// 12. AUTHENTICATION TEST ROUTE
// ========================================
app.get("/api/auth/me", authMiddleware, (req, res) => {
  res.status(200).json({
    success: true,
    message: "Authentication verified.",
    user: req.user,
  });
});

// ========================================
// 13. INVALID API ROUTES
// ========================================
app.use("/api", (req, res) => {
  res.status(404).json({
    success: false,
    message: "API route not found.",
  });
});

// ========================================
// 14. GLOBAL ERROR HANDLER
// ========================================
app.use((err, req, res, next) => {
  console.error("Backend error:", err.message);

  // Request body too large
  if (err.type === "entity.too.large" || err.status === 413) {
    return res.status(413).json({
      success: false,
      message: "Request too large. Please reduce the upload size.",
    });
  }

  // Invalid JSON
  if (
    err instanceof SyntaxError &&
    err.status === 400 &&
    "body" in err
  ) {
    return res.status(400).json({
      success: false,
      message: "Invalid JSON request body.",
    });
  }

  // CORS error
  if (err.message === "Origin not allowed by CORS") {
    return res.status(403).json({
      success: false,
      message: "Access denied.",
    });
  }

  // Client errors
  if (err.status && err.status < 500) {
    return res.status(err.status).json({
      success: false,
      message: err.message,
    });
  }

  // Do not expose internal errors to users
  return res.status(500).json({
    success: false,
    message: "Internal server error.",
  });
});

// ========================================
// 15. CONNECT DATABASE AND START SERVER
// ========================================
const startServer = async () => {
  try {
    if (!process.env.MONGO_URI) {
      throw new Error("MONGO_URI is missing.");
    }

    if (!process.env.JWT_SECRET) {
      throw new Error("JWT_SECRET is missing.");
    }

    await mongoose.connect(process.env.MONGO_URI);

    console.log("MongoDB connected successfully!");

    app.listen(PORT, "0.0.0.0", () => {
      console.log(`CampusHire backend running on port ${PORT}`);
      console.log(`Health check: /api/health`);
    });
  } catch (error) {
    console.error("Server startup failed:", error.message);
    process.exit(1);
  }
};

startServer();
