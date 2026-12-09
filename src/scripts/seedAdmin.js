/**
 * Creates the first admin account from ADMIN_NAME / ADMIN_EMAIL / ADMIN_PASSWORD in .env.
 * Safe to run more than once: an existing account with that email is left untouched.
 */
import mongoose from "mongoose";
import { connectDB } from "../config/db.js";
import { User } from "../models/User.js";

const name = process.env.ADMIN_NAME || "Admin";
const email = (process.env.ADMIN_EMAIL || "").toLowerCase().trim();
const password = process.env.ADMIN_PASSWORD || "";

if (!email || password.length < 8) {
  console.error("Set ADMIN_EMAIL and ADMIN_PASSWORD (min 8 characters) in .env first.");
  process.exit(1);
}

await connectDB();
const existing = await User.findOne({ email });
if (existing) {
  console.log(`Admin ${email} already exists, nothing to do.`);
} else {
  await User.create({ name, email, password, role: "admin" });
  console.log(`Created admin ${email}. Log in and change the password from your profile.`);
}
await mongoose.disconnect();
