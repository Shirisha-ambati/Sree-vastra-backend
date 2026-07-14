const express = require('express');
const pool = require('../db');
const authMiddleware = require('../middleware/auth');
const router = express.Router();

// GET /api/products — public (with optional category or search filter)
router.get('/', async (req, res) => {
  try {
    const { category, search } = req.query;
    let result;
    if (search) {
      result = await pool.query(
        'SELECT * FROM products WHERE name ILIKE $1 OR description ILIKE $1 ORDER BY created_at DESC',
        [`%${search}%`]
      );
    } else if (category) {
      result = await pool.query(
        'SELECT * FROM products WHERE category = $1 ORDER BY created_at DESC',
        [category]
      );
    } else {
      result = await pool.query('SELECT * FROM products ORDER BY created_at DESC');
    }
    res.json(result.rows);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to fetch products' });
  }
});

// GET /api/products/:id — public
router.get('/:id', async (req, res) => {
  try {
    const result = await pool.query('SELECT * FROM products WHERE id = $1', [req.params.id]);
    if (!result.rows.length) return res.status(404).json({ error: 'Product not found' });
    res.json(result.rows[0]);
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch product' });
  }
});

// POST /api/products — admin only
router.post('/', authMiddleware, async (req, res) => {
  try {
    const { name, category, price, stock, image_url, colors, sizes, description } = req.body;
    if (!name || !category || !price) {
      return res.status(400).json({ error: 'name, category, price are required' });
    }
    const result = await pool.query(
      `INSERT INTO products (name, category, price, stock, image_url, colors, sizes, description)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8) RETURNING *`,
      [name, category, price, stock || 0, image_url || '', colors || [], sizes || [], description || '']
    );
    res.status(201).json(result.rows[0]);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to create product' });
  }
});

// PUT /api/products/:id — admin only
router.put('/:id', authMiddleware, async (req, res) => {
  try {
    const { name, category, price, stock, image_url, colors, sizes, description } = req.body;
    const result = await pool.query(
      `UPDATE products SET
        name = COALESCE($1, name),
        category = COALESCE($2, category),
        price = COALESCE($3, price),
        stock = COALESCE($4, stock),
        image_url = COALESCE($5, image_url),
        colors = COALESCE($6, colors),
        sizes = COALESCE($7, sizes),
        description = COALESCE($8, description)
      WHERE id = $9 RETURNING *`,
      [name, category, price, stock, image_url, colors, sizes, description, req.params.id]
    );
    if (!result.rows.length) return res.status(404).json({ error: 'Product not found' });
    res.json(result.rows[0]);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to update product' });
  }
});

// DELETE /api/products/:id — admin only
router.delete('/:id', authMiddleware, async (req, res) => {
  try {
    const result = await pool.query('DELETE FROM products WHERE id = $1 RETURNING id', [req.params.id]);
    if (!result.rows.length) return res.status(404).json({ error: 'Product not found' });
    res.json({ success: true, message: 'Product deleted' });
  } catch (err) {
    res.status(500).json({ error: 'Failed to delete product' });
  }
});

module.exports = router;
