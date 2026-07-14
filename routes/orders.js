const express = require('express');
const pool = require('../db');
const authMiddleware = require('../middleware/auth');
const customerAuth = require('../middleware/customerAuth');
const router = express.Router();

// Helper: optionally verify customer token without blocking
function tryGetCustomerId(req) {
  try {
    const authHeader = req.headers['authorization'];
    if (!authHeader || !authHeader.startsWith('Bearer ')) return null;
    const jwt = require('jsonwebtoken');
    const decoded = jwt.verify(authHeader.split(' ')[1], process.env.JWT_SECRET);
    return decoded.role === 'customer' ? decoded.id : null;
  } catch {
    return null;
  }
}

// POST /api/orders — public (called from checkout); links to customer if logged in
router.post('/', async (req, res) => {
  try {
    const { customer_name, customer_phone, customer_address, items, total_price } = req.body;
    if (!customer_name || !customer_phone || !customer_address || !items || !total_price) {
      return res.status(400).json({ error: 'All fields are required' });
    }

    // Optionally link to customer account if authenticated
    const customer_id = tryGetCustomerId(req);

    const result = await pool.query(
      `INSERT INTO orders (customer_id, customer_name, customer_phone, customer_address, items, total_price)
       VALUES ($1, $2, $3, $4, $5, $6) RETURNING *`,
      [customer_id, customer_name, customer_phone, customer_address, JSON.stringify(items), total_price]
    );
    res.status(201).json({ success: true, order: result.rows[0] });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to save order' });
  }
});

// GET /api/orders — admin only
router.get('/', authMiddleware, async (req, res) => {
  try {
    const result = await pool.query(`
      SELECT o.*, c.email as customer_email
      FROM orders o
      LEFT JOIN customers c ON o.customer_id = c.id
      ORDER BY o.created_at DESC
    `);
    res.json(result.rows);
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch orders' });
  }
});

// PUT /api/orders/:id/status — admin only
router.put('/:id/status', authMiddleware, async (req, res) => {
  try {
    const { status } = req.body;
    const validStatuses = ['pending', 'processing', 'shipped', 'delivered', 'cancelled'];
    if (!validStatuses.includes(status)) {
      return res.status(400).json({ error: 'Invalid status value' });
    }
    const result = await pool.query(
      'UPDATE orders SET status = $1 WHERE id = $2 RETURNING *',
      [status, req.params.id]
    );
    if (!result.rows.length) return res.status(404).json({ error: 'Order not found' });
    res.json(result.rows[0]);
  } catch (err) {
    res.status(500).json({ error: 'Failed to update order status' });
  }
});

// DELETE /api/orders/:id — admin only
router.delete('/:id', authMiddleware, async (req, res) => {
  try {
    const result = await pool.query('DELETE FROM orders WHERE id = $1 RETURNING id', [req.params.id]);
    if (!result.rows.length) return res.status(404).json({ error: 'Order not found' });
    res.json({ success: true, message: 'Order deleted' });
  } catch (err) {
    res.status(500).json({ error: 'Failed to delete order' });
  }
});

module.exports = router;
