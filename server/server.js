require("dotenv").config();
const express = require("express");
const cors = require("cors");
const path = require("path");
const connectDB = require("./config/db");
const apiRoutes = require("./routes/api");

const app = express();
const PORT = process.env.PORT || 5000;

app.use(cors());
app.use(express.json({ limit: "15mb" }));
app.use(express.urlencoded({ extended: true, limit: "15mb" }));

// API routes — must come before the static/catch-all
app.use("/api", apiRoutes);

// Serve React build in production
if (process.env.NODE_ENV === "production") {
  const buildPath = path.join(__dirname, "../client/build");
  app.use(express.static(buildPath));
  // Only match non-API GET requests so /api/* always reaches the router above
  app.get(/^(?!\/api).*$/, (req, res) => {
    res.sendFile(path.join(buildPath, "index.html"));
  });
}

// Global error handler — always returns JSON
app.use((err, req, res, next) => {
  console.error("Unhandled error:", err.message);
  const status = err.status || err.statusCode || 500;
  res.status(status).json({ error: err.message || "Internal server error" });
});

const start = async () => {
  console.log("\n  ╔══════════════════════════════════════════╗");
  console.log("  ║  📝 FEEDBACK GENERATOR v2                ║");
  console.log("  ╚══════════════════════════════════════════╝\n");
  await connectDB();
  app.listen(PORT, () => {
    console.log(`  ✓ Server running on http://localhost:${PORT}`);
    console.log(`  ✓ API available at http://localhost:${PORT}/api`);
    console.log(`  ✓ Provider: ${process.env.LLM_PROVIDER || "gemini"}\n`);
  });
};

start();
