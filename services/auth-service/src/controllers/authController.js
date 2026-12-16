const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const User = require("../models/User");

const COOKIE_NAME = "billing_access";
const cookieOptions = () => ({
  httpOnly: true,
  secure: process.env.COOKIE_SECURE === "true",
  sameSite: "lax",
  path: "/",
  maxAge: 8 * 60 * 60 * 1000,
});

async function login(req, res) {
  try {
    const email = String(req.body.email || "").trim().toLowerCase();
    const password = String(req.body.password || "");
    if (!email || !password) return res.status(400).json({ success: false, message: "Email and password are required" });

    const user = await User.findOne({ email }).select("+passwordHash");
    if (!user || !(await bcrypt.compare(password, user.passwordHash))) {
      return res.status(401).json({ success: false, message: "Invalid email or password" });
    }

    const token = jwt.sign(
      { id: String(user._id), email: user.email, name: user.name },
      process.env.JWT_SECRET,
      { expiresIn: "8h", issuer: "mini-billing-auth", audience: "mini-billing-app" }
    );

    // The browser cannot read this token. It is sent automatically with same-site requests.
    res.cookie(COOKIE_NAME, token, cookieOptions());
    return res.json({
      success: true,
      message: "Login successful",
      data: { user: { id: String(user._id), name: user.name, email: user.email, role: user.role } },
    });
  } catch (error) {
    console.error("Login error:", error);
    return res.status(500).json({ success: false, message: "Unable to log in" });
  }
}

async function me(req, res) {
  try {
    const user = await User.findById(req.user.id).select("name email role").lean();
    if (!user) return res.status(404).json({ success: false, message: "User not found" });
    return res.json({ success: true, data: user });
  } catch (error) {
    console.error("Profile error:", error);
    return res.status(500).json({ success: false, message: "Unable to load profile" });
  }
}

function logout(_req, res) {
  res.clearCookie(COOKIE_NAME, { ...cookieOptions(), maxAge: undefined });
  return res.json({ success: true, message: "Logged out" });
}

module.exports = { login, me, logout };
