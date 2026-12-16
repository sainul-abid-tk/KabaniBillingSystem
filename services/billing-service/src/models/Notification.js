const mongoose = require("mongoose");

const notificationSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, required: true, index: true },
  invoiceId: { type: mongoose.Schema.Types.ObjectId, required: true },
  type: { type: String, required: true, default: "invoice_created" },
  message: { type: String, required: true },
  readAt: { type: Date, default: null },
  emittedAt: { type: Date, default: null },
}, { timestamps: true });

notificationSchema.index({ userId: 1, invoiceId: 1, type: 1 }, { unique: true });
notificationSchema.index({ userId: 1, createdAt: -1 });
module.exports = mongoose.model("Notification", notificationSchema);
