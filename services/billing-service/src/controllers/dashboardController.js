const mongoose = require("mongoose");
const Invoice = require("../models/Invoice");
const { ok, fail } = require("../utils/response");

async function getDashboard(req, res) {
  try {
    const userId = req.user.id;
    const [summary, recentInvoices] = await Promise.all([
      Invoice.aggregate([
        { $match: { userId: new mongoose.Types.ObjectId(userId) } },
        { $group: {
          _id: null,
          totalInvoices: { $sum: 1 },
          totalBilledPaise: { $sum: "$totalAmountPaise" },
          paidPaise: { $sum: { $cond: [{ $eq: ["$status", "Paid"] }, "$totalAmountPaise", 0] } },
          unpaidPaise: { $sum: { $cond: [{ $eq: ["$status", "Unpaid"] }, "$totalAmountPaise", 0] } },
        } },
      ]),
      Invoice.find({ userId }).populate("customerId", "name email").sort({ createdAt: -1 }).limit(6).lean(),
    ]);
    const totals = summary[0] || { totalInvoices: 0, totalBilledPaise: 0, paidPaise: 0, unpaidPaise: 0 };
    return ok(res, { ...totals, recentInvoices });
  } catch (error) {
    console.error(error);
    return fail(res, 500, "Unable to load dashboard");
  }
}

module.exports = { getDashboard };
