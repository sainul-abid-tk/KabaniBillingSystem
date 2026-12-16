const mongoose = require("mongoose");
const Customer = require("../models/Customer");
const Invoice = require("../models/Invoice");
const { ok, fail } = require("../utils/response");

async function listCustomers(req, res) {
  try {
    const query = { userId: req.user.id };
    if (req.query.search) {
      const search = String(req.query.search).trim().slice(0, 100);
      query.$or = [
        { name: { $regex: search, $options: "i" } },
        { email: { $regex: search, $options: "i" } },
      ];
    }
    const customers = await Customer.find(query).sort({ createdAt: -1 }).limit(250).lean();
    return ok(res, customers);
  } catch (error) {
    console.error(error);
    return fail(res, 500, "Unable to load customers");
  }
}

async function getCustomer(req, res) {
  if (!mongoose.isValidObjectId(req.params.id)) return fail(res, 400, "Invalid customer ID");
  const customer = await Customer.findOne({ _id: req.params.id, userId: req.user.id });
  if (!customer) return fail(res, 404, "Customer not found");
  return ok(res, customer);
}

async function createCustomer(req, res) {
  try {
    const name = String(req.body.name || "").trim();
    const email = String(req.body.email || "").trim().toLowerCase();
    const phone = String(req.body.phone || "").trim();
    if (!name || !email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return fail(res, 400, "A valid customer name and email are required");
    }
    const customer = await Customer.create({ userId: req.user.id, name, email, phone });
    return ok(res, customer, "Customer created", 201);
  } catch (error) {
    console.error(error);
    return fail(res, 500, "Unable to create customer");
  }
}

async function updateCustomer(req, res) {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) return fail(res, 400, "Invalid customer ID");
    const updates = {};
    if (req.body.name !== undefined) updates.name = String(req.body.name).trim();
    if (req.body.email !== undefined) updates.email = String(req.body.email).trim().toLowerCase();
    if (req.body.phone !== undefined) updates.phone = String(req.body.phone).trim();
    if (!updates.name || !updates.email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(updates.email)) {
      return fail(res, 400, "Valid customer name and email are required");
    }
    const customer = await Customer.findOneAndUpdate(
      { _id: req.params.id, userId: req.user.id },
      { $set: updates },
      { new: true, runValidators: true }
    );
    if (!customer) return fail(res, 404, "Customer not found");
    return ok(res, customer, "Customer updated");
  } catch (error) {
    console.error(error);
    return fail(res, 500, "Unable to update customer");
  }
}

async function deleteCustomer(req, res) {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) return fail(res, 400, "Invalid customer ID");
    const used = await Invoice.exists({ customerId: req.params.id, userId: req.user.id });
    if (used) return fail(res, 409, "This customer is linked to an invoice and cannot be deleted");
    const customer = await Customer.findOneAndDelete({ _id: req.params.id, userId: req.user.id });
    if (!customer) return fail(res, 404, "Customer not found");
    return ok(res, null, "Customer deleted");
  } catch (error) {
    console.error(error);
    return fail(res, 500, "Unable to delete customer");
  }
}

module.exports = { listCustomers, getCustomer, createCustomer, updateCustomer, deleteCustomer };
