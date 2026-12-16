const path = require("node:path");
require("dotenv").config({ path: path.resolve(__dirname, "../../../.env") });
const mongoose = require("mongoose");
const bcrypt = require("bcryptjs");
const User = require("./models/User");

async function seed() {
  if (!process.env.MONGO_URI) throw new Error("MONGO_URI is required");
  const name = process.env.SEED_ADMIN_NAME || "Demo Administrator";
  const email = (process.env.SEED_ADMIN_EMAIL || "admin@billingdemo.com").toLowerCase();
  const password = process.env.SEED_ADMIN_PASSWORD;
  if (!password || password.length < 10) throw new Error("Set SEED_ADMIN_PASSWORD to at least 10 characters");

  await mongoose.connect(process.env.MONGO_URI);
  const passwordHash = await bcrypt.hash(password, 12);
  await User.findOneAndUpdate(
    { email },
    { $set: { name, email, passwordHash, role: "admin" } },
    { upsert: true, new: true, runValidators: true }
  );
  console.log(`Demo account seeded: ${email}`);
  await mongoose.disconnect();
}

seed().catch(async (error) => {
  console.error(error);
  await mongoose.disconnect().catch(() => {});
  process.exit(1);
});
