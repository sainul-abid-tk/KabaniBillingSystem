const path = require("node:path");
require("dotenv").config({ path: path.resolve(__dirname, "../../.env") });
const mongoose = require("mongoose");
const IORedis = require("ioredis");
const { Worker } = require("bullmq");
const Notification = require("./models/Notification");

const redis = new IORedis(process.env.REDIS_URL || "redis://127.0.0.1:6379", {
  maxRetriesPerRequest: null,
});
redis.on("error", (error) => console.error("Worker Redis error:", error.message));

async function emitToUser(userId, notification) {
  const base = (process.env.GATEWAY_INTERNAL_URL || "http://127.0.0.1:4000").replace(/\/$/, "");
  const response = await fetch(`${base}/internal/notifications/emit`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "x-internal-token": process.env.INTERNAL_SERVICE_TOKEN || "",
    },
    body: JSON.stringify({ userId, notification }),
    signal: AbortSignal.timeout(8000),
  });
  if (!response.ok) throw new Error(`Gateway notification emit failed: HTTP ${response.status}`);
}

async function start() {
  if (!process.env.MONGO_URI) throw new Error("MONGO_URI is required");
  if (!process.env.INTERNAL_SERVICE_TOKEN) throw new Error("INTERNAL_SERVICE_TOKEN is required");
  await mongoose.connect(process.env.MONGO_URI);
  await redis.ping();
  console.log("Notification worker connected to MongoDB and Redis");

  const worker = new Worker("notifications", async (job) => {
    const { userId, invoiceId, invoiceNumber } = job.data;
    const filter = { userId, invoiceId, type: "invoice_created" };
    let notification = await Notification.findOne(filter);

    if (!notification) {
      try {
        notification = await Notification.create({
          ...filter,
          message: `Invoice ${invoiceNumber} created successfully`,
        });
      } catch (error) {
        // Concurrent/retried attempts can race on the unique index. Re-read the record.
        if (error.code !== 11000) throw error;
        notification = await Notification.findOne(filter);
      }
    }

    // If a previous attempt saved the notification but failed before emitting it,
    // emittedAt is still null and a retry will attempt the socket event again.
    if (!notification.emittedAt) {
      await emitToUser(userId, notification.toObject());
      notification.emittedAt = new Date();
      await notification.save();
    }

    console.log(`Notification job ${job.id} processed for ${invoiceNumber}`);
    return { notificationId: String(notification._id) };
  }, {
    connection: redis,
    concurrency: 5,
  });

  worker.on("completed", (job) => console.log(`Job ${job.id} completed`));
  worker.on("failed", (job, error) => console.error(`Job ${job && job.id} failed:`, error.message));
  worker.on("error", (error) => console.error("Worker error:", error));

  const shutdown = async () => {
    await worker.close();
    await redis.quit();
    await mongoose.disconnect();
    process.exit(0);
  };
  process.on("SIGINT", shutdown);
  process.on("SIGTERM", shutdown);
}

start().catch(async (error) => {
  console.error("Worker startup failed:", error);
  await redis.quit().catch(() => {});
  await mongoose.disconnect().catch(() => {});
  process.exit(1);
});
