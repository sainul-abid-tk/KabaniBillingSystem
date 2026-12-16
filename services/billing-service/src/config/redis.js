const IORedis = require("ioredis");

// Producer connection: fail promptly if Redis is unavailable so the API can
// report notificationQueued:false instead of hanging on an HTTP request.
const connection = new IORedis(process.env.REDIS_URL || "redis://127.0.0.1:6379", {
  maxRetriesPerRequest: 1,
  enableReadyCheck: true,
  retryStrategy(times) {
    return Math.min(times * 250, 1500);
  },
});

connection.on("error", (error) => console.error("Billing Redis error:", error.message));
module.exports = { connection };
