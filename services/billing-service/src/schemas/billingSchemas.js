const { z } = require("zod");

const customerSchema = z.object({
  name: z.string().trim().min(2, "Customer name must contain at least 2 characters").max(120),
  email: z.email("Enter a valid customer email").trim().toLowerCase(),
  phone: z.string().trim().max(30).optional().or(z.literal("")),
});

const invoiceItemSchema = z.object({
  description: z.string().trim().min(1, "Line description is required").max(250),
  quantity: z.coerce.number().int().min(1).max(100000),
  unitPricePaise: z.coerce.number().int().min(0).max(Number.MAX_SAFE_INTEGER),
});

const invoiceSchema = z.object({
  customerId: z.string().regex(/^[a-f\d]{24}$/i, "Select a valid customer"),
  dueDate: z.string().nullable().optional(),
  items: z.array(invoiceItemSchema).min(1, "Add at least one line item").max(50),
});

const invoiceStatusSchema = z.object({ status: z.enum(["Paid", "Unpaid"]) });

module.exports = { customerSchema, invoiceSchema, invoiceStatusSchema };
