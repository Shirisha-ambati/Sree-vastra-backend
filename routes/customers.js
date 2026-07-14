const express = require("express");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const { body, validationResult } = require("express-validator");
const pool = require("../db");
const customerAuth = require("../middleware/customerAuth");
const router = express.Router();

// ── Input Validation Rules ─────────────────────────────────────────────────
const registerValidation = [
  body("name")
    .trim()
    .notEmpty()
    .withMessage("Name is required")
    .isLength({ min: 2 })
    .withMessage("Name must be at least 2 characters"),
  body("email")
    .isEmail()
    .withMessage("Valid email is required")
    .normalizeEmail(),
  body("phone")
    .trim()
    .notEmpty()
    .withMessage("Phone is required")
    .isMobilePhone()
    .withMessage("Valid phone number required"),
  body("password")
    .isLength({ min: 8 })
    .withMessage("Password must be at least 8 characters")
    .matches(/[a-z]/)
    .withMessage("Password must contain lowercase")
    .matches(/[A-Z]/)
    .withMessage("Password must contain uppercase")
    .matches(/[0-9]/)
    .withMessage("Password must contain numbers"),
  body("address")
    .optional()
    .trim()
    .isLength({ max: 500 })
    .withMessage("Address too long"),
];

const loginValidation = [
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

// ── POST /api/customers/register ───────────────────────────────────────────
router.post("/register", registerValidation, async (req, res) => {
  try {
    handleValidationErrors(req, res);

    const { name, email, phone, password, address } = req.body;

    // Check if email already exists
    const existing = await pool.query(
      "SELECT id FROM customers WHERE email = $1",
      [email],
    );
    if (existing.rows.length) {
      return res
        .status(409)
        .json({ error: "Email already registered. Please login." });
    }

    const password_hash = await bcrypt.hash(password, 10);
    const result = await pool.query(
      `INSERT INTO customers (name, email, phone, password_hash, address)
       VALUES ($1, $2, $3, $4, $5) RETURNING id, name, email, phone, address, created_at`,
      [name, email.toLowerCase().trim(), phone, password_hash, address || ""],
    );

    const customer = result.rows[0];
    const token = jwt.sign(
      {
        id: customer.id,
        email: customer.email,
        role: "customer",
        name: customer.name,
      },
      process.env.JWT_SECRET,
      { expiresIn: "30d" },
    );

    res.status(201).json({ success: true, token, customer });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Registration failed" });
  }
});

// ── POST /api/customers/login ──────────────────────────────────────────────
router.post("/login", loginValidation, async (req, res) => {
  try {
    handleValidationErrors(req, res);

    const { email, password } = req.body;

    const result = await pool.query(
      "SELECT * FROM customers WHERE email = $1",
      [email.toLowerCase().trim()],
    );
    if (!result.rows.length) {
      return res.status(401).json({ error: "Invalid email or password" });
    }

    const customer = result.rows[0];
    const valid = await bcrypt.compare(password, customer.password_hash);
    if (!valid) {
      return res.status(401).json({ error: "Invalid email or password" });
    }

    const token = jwt.sign(
      {
        id: customer.id,
        email: customer.email,
        role: "customer",
        name: customer.name,
      },
      process.env.JWT_SECRET,
      { expiresIn: "30d" },
    );

    const { password_hash, ...safeCustomer } = customer;
    res.json({ success: true, token, customer: safeCustomer });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Login failed" });
  }
});

// ── GET /api/customers/profile ─────────────────────────────────────────────
router.get("/profile", customerAuth, async (req, res) => {
  try {
    const result = await pool.query(
      "SELECT id, name, email, phone, address, created_at FROM customers WHERE id = $1",
      [req.customer.id],
    );
    if (!result.rows.length)
      return res.status(404).json({ error: "Customer not found" });
    res.json(result.rows[0]);
  } catch (err) {
    res.status(500).json({ error: "Failed to fetch profile" });
  }
});

// ── PUT /api/customers/profile ─────────────────────────────────────────────
router.put("/profile", customerAuth, async (req, res) => {
  try {
    const { name, phone, address } = req.body;
    const result = await pool.query(
      `UPDATE customers SET
        name    = COALESCE($1, name),
        phone   = COALESCE($2, phone),
        address = COALESCE($3, address)
       WHERE id = $4
       RETURNING id, name, email, phone, address, created_at`,
      [name, phone, address, req.customer.id],
    );
    if (!result.rows.length)
      return res.status(404).json({ error: "Customer not found" });
    res.json({ success: true, customer: result.rows[0] });
  } catch (err) {
    res.status(500).json({ error: "Failed to update profile" });
  }
});

// ── GET /api/customers/orders ──────────────────────────────────────────────
router.get("/orders", customerAuth, async (req, res) => {
  try {
    const result = await pool.query(
      "SELECT * FROM orders WHERE customer_id = $1 ORDER BY created_at DESC",
      [req.customer.id],
    );
    res.json(result.rows);
  } catch (err) {
    res.status(500).json({ error: "Failed to fetch orders" });
  }
});

module.exports = router;
