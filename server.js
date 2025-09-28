// server.js
import express from "express";
import nodemailer from "nodemailer";
import bodyParser from "body-parser";
import dotenv from "dotenv";
import path from "path";
import { fileURLToPath } from "url";

dotenv.config();
const app = express();
const PORT = process.env.PORT || 3000;

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

app.use(bodyParser.json());
app.use(express.static(path.join(__dirname, "public")));

// In-memory DB
const users = {}; // { email: { username, phone, password } }
const otpStore = {}; // { email: { otp, expires } }

// ================================
// Clear all users and OTPs on startup
// ================================
for (const email in users) delete users[email];
for (const email in otpStore) delete otpStore[email];
console.log("🗑️ Cleared all users and OTPs on server startup");

// Setup Nodemailer
const transporter = nodemailer.createTransport({
  service: "gmail",
  auth: {
    user: process.env.SMTP_USER,
    pass: process.env.SMTP_PASS,
  },
});

// Test SMTP connection
transporter.verify((err) => {
  if (err) console.error("❌ SMTP connection failed:", err.message);
  else console.log("✅ SMTP server ready.");
});

// ================================
// Signup
// ================================
app.post("/signup", (req, res) => {
  const { username, phone, email, password } = req.body;
  if (!username || !phone || !email || !password)
    return res.status(400).json({ error: "All fields required" });

  if (users[email]) return res.status(400).json({ error: "User already exists" });

  users[email] = { username, phone, password };
  console.log(`📝 New user: ${username} (${email}, ${phone})`);

  // Generate OTP for signup verification
  const otp = Math.floor(100000 + Math.random() * 900000);
  otpStore[email] = { otp, expires: Date.now() + 5 * 60 * 1000 };

  transporter.sendMail({
    from: `"Secure App" <${process.env.SMTP_USER}>`,
    to: email,
    subject: "Signup OTP",
    text: `Your signup OTP is ${otp}. It is valid for 5 minutes.`,
  }).catch(err => console.error("❌ Signup OTP send error:", err));

  res.json({ ok: true, message: "Signup OTP sent" });
});

// ================================
// Verify OTP
// ================================
app.post("/verify-otp", (req, res) => {
  const { email, code } = req.body;
  const record = otpStore[email];

  if (!record) return res.status(400).json({ error: "No OTP sent" });
  if (Date.now() > record.expires) return res.status(400).json({ error: "OTP expired" });

  if (record.otp == code) {
    delete otpStore[email];
    console.log(`✅ OTP verified for ${email}`);
    return res.json({ ok: true, message: "OTP verified" });
  }

  res.status(400).json({ error: "Invalid OTP" });
});

// ================================
// Login
// ================================
app.post("/login", (req, res) => {
  const { email, password } = req.body;
  if (!email || !password) return res.status(400).json({ error: "Email & password required" });

  const user = users[email];
  if (!user || user.password !== password) return res.status(400).json({ error: "Invalid credentials" });

  res.json({ ok: true, message: "Login successful" });
});

// ================================
// Forgot Password
// ================================
app.post("/forgot", (req, res) => {
  const { email } = req.body;
  if (!email) return res.status(400).json({ error: "Email required" });
  if (!users[email]) return res.status(400).json({ error: "User not found" });

  const otp = Math.floor(100000 + Math.random() * 900000);
  otpStore[email] = { otp, expires: Date.now() + 5 * 60 * 1000 };

  transporter.sendMail({
    from: `"Secure App" <${process.env.SMTP_USER}>`,
    to: email,
    subject: "Password Reset OTP",
    text: `Your reset OTP is ${otp}. Valid for 5 minutes.`,
  }).catch(err => console.error("❌ Forgot password OTP send error:", err));

  res.json({ ok: true });
});

app.post("/reset-password", (req, res) => {
  const { email, otp, newPass } = req.body;
  const record = otpStore[email];

  if (!record) return res.status(400).json({ error: "No OTP sent" });
  if (Date.now() > record.expires) return res.status(400).json({ error: "OTP expired" });
  if (record.otp != otp) return res.status(400).json({ error: "Invalid OTP" });

  if (users[email]) {
    users[email].password = newPass;
    delete otpStore[email];
    console.log(`✅ Password reset for ${email}`);
    return res.json({ ok: true });
  }

  res.status(400).json({ error: "User not found" });
});

// ================================
// Delete User or Clear All
// ================================
app.post("/delete-user", (req, res) => {
  const { email } = req.body;
  if (!email) return res.status(400).json({ error: "Email required" });

  if (users[email]) {
    delete users[email];
    delete otpStore[email];
    return res.json({ ok: true, message: "User deleted successfully" });
  }
  res.status(404).json({ error: "User not found" });
});

app.post("/clear-users", (req, res) => {
  for (const email in users) delete users[email];
  for (const email in otpStore) delete otpStore[email];
  console.log("🗑️ All users and OTPs cleared");
  res.json({ ok: true, message: "All users cleared" });
});

// ================================
// Routes
// ================================
app.get("/", (req, res) => res.sendFile(path.join(__dirname, "public", "login.html")));
app.get("/signup", (req, res) => res.sendFile(path.join(__dirname, "public", "signup.html")));
app.get("/forgot", (req, res) => res.sendFile(path.join(__dirname, "public", "forgot.html")));

// ================================
// Start server
// ================================
app.listen(PORT, () => console.log(`🚀 Server running at http://localhost:${PORT}`));
