const path = require("node:path");
const crypto = require("node:crypto");
require("dotenv").config({ path: path.resolve(__dirname, "../../../.env") });

const http = require("node:http");
const express = require("express");
const cors = require("cors");
const jwt = require("jsonwebtoken");
const { parse } = require("cookie");
const { Server } = require("socket.io");

const app = express();
const server = http.createServer(app);
const PORT = Number(process.env.PORT || 4000);
const AUTH_URL = process.env.AUTH_SERVICE_URL || "http://127.0.0.1:4001";
const BILLING_URL = process.env.BILLING_SERVICE_URL || "http://127.0.0.1:4002";
const JWT_SECRET = process.env.JWT_SECRET;
const INTERNAL_TOKEN = process.env.INTERNAL_SERVICE_TOKEN;

if (!JWT_SECRET || !INTERNAL_TOKEN) throw new Error("JWT_SECRET and INTERNAL_SERVICE_TOKEN must be configured");

const allowedOrigins = (process.env.FRONTEND_ORIGIN || "http://localhost:3000,http://localhost")
  .split(",").map((value) => value.trim()).filter(Boolean);

app.disable("x-powered-by");
app.use(cors({
  origin(origin, callback) {
    if (!origin || allowedOrigins.includes(origin)) return callback(null, true);
    return callback(new Error("Origin not allowed by CORS"));
  },
  credentials: true,
  methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
  allowedHeaders: ["Content-Type", "Authorization", "X-Request-ID"],
}));
app.use(express.json({ limit: "1mb" }));

const io = new Server(server, {
  cors: { origin: allowedOrigins, credentials: true, methods: ["GET", "POST"] },
  path: "/socket.io",
});

io.use((socket, next) => {
  try {
    const cookies = parse(socket.handshake.headers.cookie || "");
    const token = cookies.billing_access || socket.handshake.auth?.token;
    if (!token) return next(new Error("Authentication required"));
    const decoded = jwt.verify(token, JWT_SECRET, { issuer: "mini-billing-auth", audience: "mini-billing-app" });
    socket.data.userId = String(decoded.id);
    return next();
  } catch (_error) {
    return next(new Error("Invalid or expired token"));
  }
});

io.on("connection", (socket) => {
  socket.join(`user:${socket.data.userId}`);
  console.log(`Socket connected for user ${socket.data.userId}`);
});

app.get("/health", (_req, res) => res.json({ success: true, service: "gateway" }));

// Worker-only endpoint. It requires a separate internal secret and never accepts
// a user ID from a browser-facing notification API.
app.post("/internal/notifications/emit", (req, res) => {
  const supplied = Buffer.from(String(req.headers["x-internal-token"] || ""));
  const expected = Buffer.from(INTERNAL_TOKEN);
  const authorized = supplied.length === expected.length && crypto.timingSafeEqual(supplied, expected);
  if (!authorized) return res.status(401).json({ success: false, message: "Unauthorized internal request" });

  const { userId, notification } = req.body || {};
  if (!userId || !notification || !notification._id) return res.status(400).json({ success: false, message: "userId and notification are required" });
  io.to(`user:${String(userId)}`).emit("notification:new", notification);
  return res.json({ success: true });
});

async function forwardRequest(req, res, targetBase) {
  try {
    const targetUrl = new URL(req.originalUrl, targetBase);
    const headers = { Accept: "application/json" };
    if (req.headers.authorization) headers.Authorization = req.headers.authorization;
    if (req.headers.cookie) headers.Cookie = req.headers.cookie;
    if (req.headers["content-type"]) headers["Content-Type"] = req.headers["content-type"];
    if (req.headers["x-request-id"]) headers["X-Request-ID"] = req.headers["x-request-id"];

    const options = { method: req.method, headers, signal: AbortSignal.timeout(20000) };
    if (!["GET", "HEAD"].includes(req.method.toUpperCase())) {
      options.body = JSON.stringify(req.body || {});
      headers["Content-Type"] = "application/json";
    }

    const upstream = await fetch(targetUrl, options);
    const body = await upstream.text();
    const setCookies = upstream.headers.getSetCookie?.() || [];
    if (setCookies.length) res.setHeader("Set-Cookie", setCookies);
    res.status(upstream.status);
    res.set("Content-Type", upstream.headers.get("content-type") || "application/json; charset=utf-8");
    return res.send(body);
  } catch (error) {
    console.error("Gateway forwarding error:", error.message);
    return res.status(502).json({ success: false, message: "Upstream service unavailable" });
  }
}

app.use("/api/auth", (req, res) => forwardRequest(req, res, AUTH_URL));
app.use("/api", (req, res) => forwardRequest(req, res, BILLING_URL));
app.use((error, _req, res, _next) => {
  console.error(error);
  res.status(500).json({ success: false, message: "Gateway error" });
});

server.listen(PORT, "0.0.0.0", () => console.log(`API Gateway + Socket.IO running on port ${PORT}`));

async function shutdown() {
  io.close();
  server.close(() => process.exit(0));
}
process.on("SIGINT", shutdown);
process.on("SIGTERM", shutdown);
