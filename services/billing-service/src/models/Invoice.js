const mongoose = require("mongoose");

const itemSchema = new mongoose.Schema({
  description: { type: String, required: true, trim: true, maxlength: 250 },
  quantity: { type: Number, required: true, min: 1, max: 100000 },
  unitPricePaise: { type: Number, required: true, min: 0, max: Number.MAX_SAFE_INTEGER },
  lineTotalPaise: { type: Number, required: true, min: 0, max: Number.MAX_SAFE_INTEGER },
}, { _id: false });

const invoiceSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, required: true, index: true },
  customerId: { type: mongoose.Schema.Types.ObjectId, ref: "Customer", required: true },
  invoiceNumber: { type: String, required: true },
  items: { type: [itemSchema], required: true, validate: [(items) => items.length > 0, "At least one line item is required"] },
  totalAmountPaise: { type: Number, required: true, min: 0 },
  status: { type: String, enum: ["Unpaid", "Paid"], default: "Unpaid", index: true },
  invoiceDate: { type: Date, default: Date.now },
  dueDate: { type: Date, default: null },
}, { timestamps: true });

invoiceSchema.index({ userId: 1, invoiceNumber: 1 }, { unique: true });
invoiceSchema.index({ userId: 1, createdAt: -1 });
module.exports = mongoose.model("Invoice", invoiceSchema);
