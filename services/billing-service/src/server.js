const path = require("node:path");
require("dotenv").config({ path: path.resolve(__dirname, "../../../.env") });
const express = require("express");
const helmet = require("helmet");
const cookieParser = require("cookie-parser");
const { rateLimit } = require("express-rate-limit");
const mongoose = require("mongoose");
const { connectDB } = require("./config/db");
const { connection } = require("./config/redis");
const { notificationQueue } = require("./queues/notificationQueue");

const app = express();
const PORT = Number(process.env.BILLING_PORT || 4002);
app.disable("x-powered-by");
app.use(helmet());
app.use(express.json({ limit: "1mb" }));
app.use(cookieParser());
app.get("/health", (_req, res) => res.json({ success: true, service: "billing-service" }));
app.use("/api", rateLimit({ windowMs: 60 * 1000, limit: 300, standardHeaders: "draft-8", legacyHeaders: false }));
app.use("/api", require("./routes/billingRoutes"));
app.use((error, _req, res, _next) => {
  console.error(error);
  res.status(500).json({ success: false, message: "Billing service error" });
});

async function start() {
  if (!process.env.JWT_SECRET || process.env.JWT_SECRET.length < 32) throw new Error("JWT_SECRET is required");
  await connectDB();
  await connection.ping();
  app.listen(PORT, "0.0.0.0", () => console.log(`Billing Service running on port ${PORT}`));
}
start().catch((error) => { console.error(error); process.exit(1); });

async function shutdown() {
  await notificationQueue.close().catch(() => {});
  await connection.quit().catch(() => {});
  await mongoose.disconnect().catch(() => {});
  process.exit(0);
}
process.on("SIGINT", shutdown);
process.on("SIGTERM", shutdown);
