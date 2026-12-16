const { Queue } = require("bullmq");
const { connection } = require("../config/redis");

const notificationQueue = new Queue("notifications", {
  connection,
  defaultJobOptions: {
    attempts: 3,
    backoff: { type: "exponential", delay: 1500 },
    removeOnComplete: { count: 1000 },
    removeOnFail: { count: 500 },
  },
});

module.exports = { notificationQueue };
