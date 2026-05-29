const express = require("express");
const rateLimit = require("express-rate-limit");
const argon2 = require("argon2");
const bcrypt = require("bcryptjs");
const { get, run } = require("../db/database");
const { logAction } = require("../services/auditService");
const { logSecurityError } = require("../services/securityLogger");
const {
  sanitizeText,
  sanitizeCnic,
  isValidCnic,
  isValidName,
  isStrongPassword,
  isValidOtp,
  PASSWORD_MAX_LENGTH,
  hasSqlInjectionRisk,
} = require("../utils/validation");

const router = express.Router();
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 10,
  standardHeaders: true,
  legacyHeaders: false,
  message: "Too many authentication attempts. Please try again later.",
});

router.get("/register", (req, res) => {
  res.render("register", { error: null, success: null });
});

router.post("/register", async (req, res) => {
  try {
    const cnic = sanitizeCnic(req.body.cnic);
    const fullName = sanitizeText(req.body.fullName);
    const motherName = sanitizeText(req.body.motherName);
    const password = String(req.body.password || "");

    if (!isValidCnic(cnic) || !isValidName(fullName) || !isValidName(motherName)) {
      return res.render("register", { error: "Invalid input format.", success: null });
    }
    if (hasSqlInjectionRisk(cnic) || hasSqlInjectionRisk(fullName) || hasSqlInjectionRisk(motherName)) {
      return res.render("register", { error: "Invalid input format.", success: null });
    }

    if (!isStrongPassword(password)) {
      return res.render("register", {
        error:
          `Password must be 8-${PASSWORD_MAX_LENGTH} characters and include uppercase, lowercase, number, and special character.`,
        success: null,
      });
    }

    const existing = await get("SELECT id FROM users WHERE cnic = ?", [cnic]);
    if (existing) return res.render("register", { error: "CNIC already registered.", success: null });

    const hash = await argon2.hash(password, { type: argon2.argon2id });
    await run(
      "INSERT INTO users (cnic, full_name, mother_name, password_hash, role) VALUES (?, ?, ?, ?, 'voter')",
      [cnic, fullName, motherName, hash]
    );
    return res.render("register", {
      error: null,
      success: "Registration successful. Please login.",
      showLoginLink: true,
    });
  } catch (error) {
    logSecurityError("REGISTER_FAILED", error, { ip: req.ip });
    return res.render("register", { error: "Registration failed.", success: null });
  }
});

router.get("/login", (req, res) => {
  res.render("login", { error: null });
});

router.post("/login", authLimiter, async (req, res) => {
  try {
    const cnic = sanitizeCnic(req.body.cnic);
    const fullName = sanitizeText(req.body.fullName);
    const motherName = sanitizeText(req.body.motherName);
    const password = String(req.body.password || "");

    if (!isValidCnic(cnic) || !isValidName(fullName) || !isValidName(motherName)) {
      await logAction(null, "LOGIN_VALIDATION_FAILED", { cnic }, req.ip);
      return res.render("login", { error: "Invalid credentials." });
    }
    if (hasSqlInjectionRisk(cnic) || hasSqlInjectionRisk(fullName) || hasSqlInjectionRisk(motherName)) {
      return res.render("login", { error: "Invalid credentials." });
    }
    if (password.length > PASSWORD_MAX_LENGTH) {
      return res.render("login", { error: "Invalid credentials." });
    }

    const user = await get("SELECT * FROM users WHERE cnic = ?", [cnic]);
    if (!user) {
      await logAction(null, "LOGIN_USER_NOT_FOUND", { cnic }, req.ip);
      return res.render("login", { error: "Invalid credentials." });
    }
    if (
      user.full_name.trim().toLowerCase() !== (fullName || "").trim().toLowerCase() ||
      user.mother_name.trim().toLowerCase() !== (motherName || "").trim().toLowerCase()
    ) {
      await logAction(user.id, "LOGIN_IDENTITY_MISMATCH", { cnic }, req.ip);
      return res.render("login", { error: "Identity verification failed." });
    }

    let ok = false;
    if (String(user.password_hash || "").startsWith("$argon2")) {
      ok = await argon2.verify(user.password_hash, password);
    } else {
      ok = await bcrypt.compare(password, user.password_hash);
      if (ok) {
        const newHash = await argon2.hash(password, { type: argon2.argon2id });
        await run("UPDATE users SET password_hash = ? WHERE id = ?", [newHash, user.id]);
      }
    }
    if (!ok) {
      await logAction(user.id, "LOGIN_PASSWORD_MISMATCH", {}, req.ip);
      return res.render("login", { error: "Invalid credentials." });
    }

    const otp = Math.floor(100000 + Math.random() * 900000).toString();
    req.session.pendingUser = {
      id: user.id,
      fullName: user.full_name,
      role: user.role,
      otp,
      expiresAt: Date.now() + 5 * 60 * 1000,
      loginContext: {
        ipAddress: req.ip,
        userAgent: req.get("user-agent") || "Unknown device",
        loginAt: new Date().toISOString(),
      },
    };

    await logAction(user.id, "OTP_GENERATED", { cnic }, req.ip);
    return res.render("verify-otp", { error: null, otpDemo: otp });
  } catch (error) {
    logSecurityError("LOGIN_FAILED", error, { ip: req.ip });
    return res.render("login", { error: "Login failed. Try again." });
  }
});

router.post("/verify-otp", authLimiter, async (req, res) => {
  const pending = req.session.pendingUser;
  if (!pending || pending.expiresAt < Date.now()) {
    return res.redirect("/login");
  }

  const otp = sanitizeText(req.body.otp);
  if (!isValidOtp(otp) || otp !== pending.otp) {
    return res.render("verify-otp", { error: "Invalid OTP.", otpDemo: pending.otp });
  }

  await new Promise((resolve, reject) => {
    req.session.regenerate((error) => {
      if (error) return reject(error);
      req.session.user = {
        id: pending.id,
        fullName: pending.fullName,
        role: pending.role,
      };
      req.session.loginContext = pending.loginContext || null;
      return resolve();
    });
  });

  await logAction(req.session.user.id, "LOGIN_SUCCESS", {}, req.ip);
  return res.redirect(req.session.user.role === "admin" ? "/admin" : "/dashboard");
});

router.get("/change-password", ensureAuthenticatedView, (req, res) => {
  res.render("change-password", { error: null, success: null });
});

router.post("/change-password", authLimiter, ensureAuthenticatedView, async (req, res) => {
  try {
    const currentPassword = String(req.body.currentPassword || "");
    const newPassword = String(req.body.newPassword || "");
    const confirmPassword = String(req.body.confirmPassword || "");

    if (!currentPassword || !newPassword || !confirmPassword) {
      return res.render("change-password", { error: "All fields are required.", success: null });
    }
    if (newPassword !== confirmPassword) {
      return res.render("change-password", { error: "New passwords do not match.", success: null });
    }
    if (!isStrongPassword(newPassword)) {
      return res.render("change-password", {
        error:
          `Password must be 8-${PASSWORD_MAX_LENGTH} characters and include uppercase, lowercase, number, and special character.`,
        success: null,
      });
    }

    const user = await get("SELECT id, password_hash FROM users WHERE id = ?", [req.session.user.id]);
    if (!user) {
      return res.render("change-password", { error: "User not found.", success: null });
    }

    let validCurrent = false;
    if (String(user.password_hash || "").startsWith("$argon2")) {
      validCurrent = await argon2.verify(user.password_hash, currentPassword);
    } else {
      validCurrent = await bcrypt.compare(currentPassword, user.password_hash);
    }
    if (!validCurrent) {
      return res.render("change-password", { error: "Current password is incorrect.", success: null });
    }

    const newHash = await argon2.hash(newPassword, { type: argon2.argon2id });
    await run("UPDATE users SET password_hash = ? WHERE id = ?", [newHash, user.id]);
    await logAction(user.id, "PASSWORD_CHANGED", {}, req.ip);
    return res.render("change-password", {
      error: null,
      success: "Password updated successfully.",
    });
  } catch (error) {
    logSecurityError("PASSWORD_CHANGE_FAILED", error, { userId: req.session?.user?.id, ip: req.ip });
    return res.render("change-password", { error: "Could not change password.", success: null });
  }
});

router.get("/logout", async (req, res) => {
  if (req.session.user) {
    await logAction(req.session.user.id, "LOGOUT", {}, req.ip);
  }
  req.session.destroy((err) => {
    if (err) {
      logSecurityError("LOGOUT_FAILED", err, { userId: req.session?.user?.id, ip: req.ip });
      return res.redirect("/");
    }
    res.clearCookie("sv.sid");
    return res.redirect("/");
  });
});

module.exports = router;

function ensureAuthenticatedView(req, res, next) {
  if (!req.session.user) return res.redirect("/login");
  return next();
}
