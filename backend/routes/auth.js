// POST /api/auth/register  and  POST /api/auth/login
// Also GET /api/auth/me (who is logged in) and PUT /api/auth/settings
// (chatbot name + theme, saved on the user).
const express = require("express");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const User = require("../models/User");
const { auth } = require("../middleware/auth");

const router = express.Router();

function makeToken(user) {
  return jwt.sign({ id: user._id, role: user.role }, process.env.JWT_SECRET, { expiresIn: "7d" });
}

function userInfo(user) {
  return { id: user._id, name: user.name, email: user.email, role: user.role,
           chatbotName: user.chatbotName, theme: user.theme };
}

function isAdminEmail(email) {
  return process.env.ADMIN_EMAIL && email.toLowerCase() === process.env.ADMIN_EMAIL.toLowerCase();
}

// Register a new account.
router.post("/register", async (req, res) => {
  try {
    const { name, email, password } = req.body || {};
    if (!name || !email || !password) return res.status(400).json({ message: "Name, email and password are all required." });
    if (password.length < 6) return res.status(400).json({ message: "Password must be at least 6 characters." });
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return res.status(400).json({ message: "Please enter a valid email address." });
    const exists = await User.findOne({ email: email.toLowerCase() });
    if (exists) return res.status(400).json({ message: "An account with this email already exists. Please log in." });
    const hashed = await bcrypt.hash(password, 10);
    const user = await User.create({
      name: name.trim(), email: email.toLowerCase(), password: hashed,
      role: isAdminEmail(email) ? "admin" : "user",
    });
    res.status(201).json({ token: makeToken(user), user: userInfo(user) });
  } catch (err) { console.error("Register error:", err); res.status(500).json({ message: "Registration failed. Please try again." }); }
});

// Log in with an existing account.
router.post("/login", async (req, res) => {
  try {
    const { email, password } = req.body || {};
    if (!email || !password) return res.status(400).json({ message: "Email and password are required." });
    const user = await User.findOne({ email: email.toLowerCase() }).select("+password");
    if (!user) return res.status(400).json({ message: "No account with this email. Please register first." });
    const ok = await bcrypt.compare(password, user.password);
    if (!ok) return res.status(400).json({ message: "Wrong password. Please try again." });
    // If the admin email was set after this account was created, upgrade it now.
    if (isAdminEmail(user.email) && user.role !== "admin") { user.role = "admin"; await user.save(); }
    res.json({ token: makeToken(user), user: userInfo(user) });
  } catch (err) { console.error("Login error:", err); res.status(500).json({ message: "Login failed. Please try again." }); }
});

// Who is logged in right now (used by the frontend on page load).
router.get("/me", auth, (req, res) => res.json({ user: userInfo(req.user) }));

// Save chatbot name and theme.
router.put("/settings", auth, async (req, res) => {
  try {
    const { chatbotName, theme } = req.body || {};
    if (chatbotName !== undefined) {
      if (typeof chatbotName !== "string" || !chatbotName.trim() || chatbotName.trim().length > 30)
        return res.status(400).json({ message: "Chatbot name must be 1 to 30 characters." });
      req.user.chatbotName = chatbotName.trim();
    }
    if (theme !== undefined) {
      if (!["light", "dark"].includes(theme)) return res.status(400).json({ message: "Theme must be light or dark." });
      req.user.theme = theme;
    }
    await req.user.save();
    res.json({ user: userInfo(req.user) });
  } catch (err) { res.status(500).json({ message: "Could not save settings." }); }
});

module.exports = router;
