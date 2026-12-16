const mongoose = require("mongoose");
const Customer = require("../models/Customer");
const Invoice = require("../models/Invoice");
const { notificationQueue } = require("../queues/notificationQueue");
const { ok, fail } = require("../utils/response");

function calculateItems(inputItems) {
  if (!Array.isArray(inputItems) || inputItems.length === 0 || inputItems.length > 50) {
    throw new Error("Add between 1 and 50 invoice items");
  }
  const items = inputItems.map((item) => {
    const description = String(item.description || "").trim();
    const quantity = Number(item.quantity);
    const unitPricePaise = Number(item.unitPricePaise);
    if (!description || description.length > 250) throw new Error("Every item needs a valid description");
    if (!Number.isSafeInteger(quantity) || quantity < 1 || quantity > 100000) throw new Error("Quantity must be a positive whole number");
    if (!Number.isSafeInteger(unitPricePaise) || unitPricePaise < 0) throw new Error("Unit price must be a non-negative amount in paise");
    const lineTotalPaise = quantity * unitPricePaise;
    if (!Number.isSafeInteger(lineTotalPaise)) throw new Error("Line total is too large");
    return { description, quantity, unitPricePaise, lineTotalPaise };
  });
  const totalAmountPaise = items.reduce((sum, item) => sum + item.lineTotalPaise, 0);
  if (!Number.isSafeInteger(totalAmountPaise)) throw new Error("Invoice total is too large");
  return { items, totalAmountPaise };
}

function invoiceNumber() {
  const date = new Date().toISOString().slice(0, 10).replaceAll("-", "");
  const suffix = Math.floor(1000 + Math.random() * 9000);
  return `INV-${date}-${suffix}`;
}

async function listInvoices(req, res) {
  try {
    const query = { userId: req.user.id };
    if (["Paid", "Unpaid"].includes(req.query.status)) query.status = req.query.status;
    const invoices = await Invoice.find(query)
      .populate("customerId", "name email")
      .sort({ createdAt: -1 }).limit(300).lean();
    return ok(res, invoices);
  } catch (error) {
    console.error(error);
    return fail(res, 500, "Unable to load invoices");
  }
}

async function getInvoice(req, res) {
  if (!mongoose.isValidObjectId(req.params.id)) return fail(res, 400, "Invalid invoice ID");
  const invoice = await Invoice.findOne({ _id: req.params.id, userId: req.user.id }).populate("customerId", "name email");
  if (!invoice) return fail(res, 404, "Invoice not found");
  return ok(res, invoice);
}

async function createInvoice(req, res) {
  try {
    const customerId = String(req.body.customerId || "");
    if (!mongoose.isValidObjectId(customerId)) return fail(res, 400, "Select a valid customer");
    const customer = await Customer.findOne({ _id: customerId, userId: req.user.id });
    if (!customer) return fail(res, 404, "Customer not found");

    const { items, totalAmountPaise } = calculateItems(req.body.items);
    const dueDate = req.body.dueDate ? new Date(req.body.dueDate) : null;
    if (dueDate && Number.isNaN(dueDate.getTime())) return fail(res, 400, "Invalid due date");

    const invoice = await Invoice.create({
      userId: req.user.id,
      customerId,
      invoiceNumber: invoiceNumber(),
      items,
      totalAmountPaise,
      status: "Unpaid",
      dueDate,
    });

    let notificationQueued = true;
    try {
      await notificationQueue.add("invoice-created", {
        userId: String(req.user.id),
        invoiceId: String(invoice._id),
        invoiceNumber: invoice.invoiceNumber,
      }, {
        jobId: `invoice-notification-${invoice._id}`,
        attempts: 3,
        backoff: { type: "exponential", delay: 1500 },
        removeOnComplete: { count: 1000 },
        removeOnFail: { count: 500 },
      });
    } catch (queueError) {
      notificationQueued = false;
      console.error("Invoice saved but notification enqueue failed:", queueError.message);
    }

    const populated = await Invoice.findById(invoice._id).populate("customerId", "name email");
    return res.status(201).json({
      success: true,
      message: notificationQueued ? "Invoice created" : "Invoice created, but notification could not be queued",
      data: { invoice: populated, notificationQueued },
    });
  } catch (error) {
    if (error.message && /invoice items|item needs|Quantity|Unit price|Line total|Invoice total/.test(error.message)) {
      return fail(res, 400, error.message);
    }
    console.error(error);
    return fail(res, 500, "Unable to create invoice");
  }
}

async function updateInvoice(req, res) {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) return fail(res, 400, "Invalid invoice ID");
    const invoice = await Invoice.findOne({ _id: req.params.id, userId: req.user.id });
    if (!invoice) return fail(res, 404, "Invoice not found");
    if (invoice.status !== "Unpaid") return fail(res, 409, "Only unpaid invoices can be edited");

    const customerId = String(req.body.customerId || invoice.customerId);
    if (!mongoose.isValidObjectId(customerId)) return fail(res, 400, "Select a valid customer");
    const customer = await Customer.findOne({ _id: customerId, userId: req.user.id });
    if (!customer) return fail(res, 404, "Customer not found");
    const { items, totalAmountPaise } = calculateItems(req.body.items);

    invoice.customerId = customerId;
    invoice.items = items;
    invoice.totalAmountPaise = totalAmountPaise;
    if (req.body.dueDate !== undefined) {
      invoice.dueDate = req.body.dueDate ? new Date(req.body.dueDate) : null;
      if (invoice.dueDate && Number.isNaN(invoice.dueDate.getTime())) return fail(res, 400, "Invalid due date");
    }
    await invoice.save();
    await invoice.populate("customerId", "name email");
    return ok(res, invoice, "Invoice updated");
  } catch (error) {
    if (error.message && /invoice items|item needs|Quantity|Unit price|Line total|Invoice total/.test(error.message)) {
      return fail(res, 400, error.message);
    }
    console.error(error);
    return fail(res, 500, "Unable to update invoice");
  }
}

async function updateInvoiceStatus(req, res) {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) return fail(res, 400, "Invalid invoice ID");
    const status = String(req.body.status || "");
    if (!["Paid", "Unpaid"].includes(status)) return fail(res, 400, "Status must be Paid or Unpaid");
    const invoice = await Invoice.findOneAndUpdate(
      { _id: req.params.id, userId: req.user.id },
      { $set: { status } },
      { new: true, runValidators: true }
    ).populate("customerId", "name email");
    if (!invoice) return fail(res, 404, "Invoice not found");
    return ok(res, invoice, `Invoice marked ${status}`);
  } catch (error) {
    console.error(error);
    return fail(res, 500, "Unable to update invoice status");
  }
}

module.exports = { listInvoices, getInvoice, createInvoice, updateInvoice, updateInvoiceStatus };
