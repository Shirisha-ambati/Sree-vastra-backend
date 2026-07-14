const express = require('express');
const pool = require('../db');
const authMiddleware = require('../middleware/auth');
const router = express.Router();

// GET /api/stats — admin only
router.get('/', authMiddleware, async (req, res) => {
  try {
    const [totalOrders, revenue, pending, lowStock, totalProducts] = await Promise.all([
      pool.query('SELECT COUNT(*) FROM orders'),
      pool.query("SELECT COALESCE(SUM(total_price), 0) as total FROM orders WHERE status != 'cancelled'"),
      pool.query("SELECT COUNT(*) FROM orders WHERE status = 'pending'"),
      pool.query('SELECT COUNT(*) FROM products WHERE stock < 10'),
      pool.query('SELECT COUNT(*) FROM products')
    ]);

    res.json({
      totalOrders: parseInt(totalOrders.rows[0].count),
      totalRevenue: parseFloat(revenue.rows[0].total),
      pendingOrders: parseInt(pending.rows[0].count),
      lowStockItems: parseInt(lowStock.rows[0].count),
      totalProducts: parseInt(totalProducts.rows[0].count)
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to fetch stats' });
  }
});

module.exports = router;
