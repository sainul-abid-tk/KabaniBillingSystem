const path = require("node:path");
require("dotenv").config({ path: path.resolve(__dirname, "../../../.env") });
const express = require("express");
const helmet = require("helmet");
const cookieParser = require("cookie-parser");
const { rateLimit } = require("express-rate-limit");
const { connectDB } = require("./config/db");

const app = express();
const PORT = Number(process.env.AUTH_PORT || 4001);
app.disable("x-powered-by");
app.use(helmet());
app.use(express.json({ limit: "1mb" }));
app.use(cookieParser());
app.get("/health", (_req, res) => res.json({ success: true, service: "auth-service" }));
app.use("/api/auth/login", rateLimit({ windowMs: 15 * 60 * 1000, limit: 30, standardHeaders: "draft-8", legacyHeaders: false }));
app.use("/api/auth", require("./routes/authRoutes"));
app.use((error, _req, res, _next) => {
  console.error(error);
  res.status(500).json({ success: false, message: "Auth service error" });
});

async function start() {
  if (!process.env.JWT_SECRET || process.env.JWT_SECRET.length < 32) throw new Error("Set a JWT_SECRET of at least 32 characters");
  await connectDB();
  app.listen(PORT, "0.0.0.0", () => console.log(`Auth Service running on port ${PORT}`));
}
start().catch((error) => { console.error(error); process.exit(1); });
