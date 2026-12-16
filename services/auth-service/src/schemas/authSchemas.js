const { z } = require("zod");

const loginSchema = z.object({
  email: z.email("Enter a valid email address").trim().toLowerCase(),
  password: z.string().min(8, "Password must contain at least 8 characters").max(128),
});

module.exports = { loginSchema };
