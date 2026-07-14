const express = require("express");
const jwt = require("jsonwebtoken");
const { body, validationResult } = require("express-validator");
const router = express.Router();

// ── Input Validation ───────────────────────────────────────────────────────
const adminLoginValidation = [
  body("email").isEmail().withMessage("Valid email required").normalizeEmail(),
  body("password").notEmpty().withMessage("Password required"),
];

// ── Helper: Validation error response ──────────────────────────────────────
const handleValidationErrors = (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res
      .status(400)
      .json({ error: "Validation failed", details: errors.array() });
  }
};

// ── Hardcoded admin credentials (should use database in production) ────────
const ADMIN_EMAIL = process.env.ADMIN_EMAIL || "admin@sreevastrm.com";
const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD || "admin123";

// POST /api/auth/admin-login
router.post("/admin-login", adminLoginValidation, (req, res) => {
  try {
    handleValidationErrors(req, res);

    const { email, password } = req.body;

    // Simple comparison (in production, use bcrypt with DB)
    if (email !== ADMIN_EMAIL || password !== ADMIN_PASSWORD) {
      return res.status(401).json({ error: "Invalid credentials" });
    }

    const token = jwt.sign(
      { role: "admin", email: email, name: "Sree Vastram Admin" },
      process.env.JWT_SECRET,
      { expiresIn: "8h" },
    );

    res.json({ success: true, token, message: "Login successful" });
  } catch (err) {
    console.error("Admin login error:", err.message);
    res.status(500).json({ error: "Login failed" });
  }
});

module.exports = router;
