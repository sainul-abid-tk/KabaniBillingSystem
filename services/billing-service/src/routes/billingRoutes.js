const express = require("express");
const { requireAuth } = require("../middleware/auth");
const { validate } = require("../middleware/validate");
const { customerSchema, invoiceSchema, invoiceStatusSchema } = require("../schemas/billingSchemas");
const customers = require("../controllers/customerController");
const invoices = require("../controllers/invoiceController");
const dashboard = require("../controllers/dashboardController");
const notifications = require("../controllers/notificationController");
const router = express.Router();

router.use(requireAuth);
router.get("/dashboard", dashboard.getDashboard);
router.get("/customers", customers.listCustomers);
router.post("/customers", validate(customerSchema), customers.createCustomer);
router.get("/customers/:id", customers.getCustomer);
router.put("/customers/:id", validate(customerSchema), customers.updateCustomer);
router.delete("/customers/:id", customers.deleteCustomer);
router.get("/invoices", invoices.listInvoices);
router.post("/invoices", validate(invoiceSchema), invoices.createInvoice);
router.get("/invoices/:id", invoices.getInvoice);
router.put("/invoices/:id", validate(invoiceSchema), invoices.updateInvoice);
router.patch("/invoices/:id/status", validate(invoiceStatusSchema), invoices.updateInvoiceStatus);
router.get("/notifications", notifications.listNotifications);
router.patch("/notifications/:id/read", notifications.markRead);

module.exports = router;
