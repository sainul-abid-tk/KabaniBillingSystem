const mongoose = require("mongoose");

const customerSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, required: true, index: true },
  name: { type: String, required: true, trim: true, maxlength: 120 },
  email: { type: String, required: true, trim: true, lowercase: true, maxlength: 180 },
  phone: { type: String, trim: true, default: "", maxlength: 30 },
}, { timestamps: true });

customerSchema.index({ userId: 1, email: 1 });
module.exports = mongoose.model("Customer", customerSchema);
