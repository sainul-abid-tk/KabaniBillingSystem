const mongoose = require("mongoose");
const Notification = require("../models/Notification");
const { ok, fail } = require("../utils/response");

async function listNotifications(req, res) {
  try {
    const notifications = await Notification.find({ userId: req.user.id }).sort({ createdAt: -1 }).limit(100).lean();
    return ok(res, notifications);
  } catch (error) {
    console.error(error);
    return fail(res, 500, "Unable to load notifications");
  }
}

async function markRead(req, res) {
  if (!mongoose.isValidObjectId(req.params.id)) return fail(res, 400, "Invalid notification ID");
  const notification = await Notification.findOneAndUpdate(
    { _id: req.params.id, userId: req.user.id },
    { $set: { readAt: new Date() } },
    { new: true }
  );
  if (!notification) return fail(res, 404, "Notification not found");
  return ok(res, notification, "Notification marked as read");
}

module.exports = { listNotifications, markRead };
