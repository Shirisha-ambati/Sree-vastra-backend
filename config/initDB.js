const pool = require('../db');

async function initDB() {
  try {
    // ── Customers table ──────────────────────────────────────────────────────
    await pool.query(`
      CREATE TABLE IF NOT EXISTS customers (
        id            SERIAL PRIMARY KEY,
        name          TEXT NOT NULL,
        email         TEXT UNIQUE NOT NULL,
        phone         TEXT NOT NULL,
        password_hash TEXT NOT NULL,
        address       TEXT DEFAULT '',
        created_at    TIMESTAMPTZ DEFAULT NOW()
      );
    `);

    // ── Products table (with JSONB images for multi-color support) ───────────
    await pool.query(`
      CREATE TABLE IF NOT EXISTS products (
        id          SERIAL PRIMARY KEY,
        name        TEXT NOT NULL,
        category    TEXT NOT NULL,
        price       NUMERIC(10,2) NOT NULL,
        stock       INTEGER DEFAULT 0,
        image_url   TEXT,
        images      JSONB DEFAULT '{}',
        colors      TEXT[],
        sizes       TEXT[],
        description TEXT,
        created_at  TIMESTAMPTZ DEFAULT NOW()
      );
    `);

    // Add images column if it doesn't exist on older installs
    await pool.query(`
      ALTER TABLE products ADD COLUMN IF NOT EXISTS images JSONB DEFAULT '{}';
    `);

    // ── Orders table ─────────────────────────────────────────────────────────
    await pool.query(`
      CREATE TABLE IF NOT EXISTS orders (
        id               SERIAL PRIMARY KEY,
        customer_id      INTEGER REFERENCES customers(id) ON DELETE SET NULL,
        customer_name    TEXT NOT NULL,
        customer_phone   TEXT NOT NULL,
        customer_address TEXT NOT NULL,
        items            JSONB NOT NULL,
        total_price      NUMERIC(10,2) NOT NULL,
        status           TEXT DEFAULT 'pending',
        created_at       TIMESTAMPTZ DEFAULT NOW()
      );
    `);

    // Add customer_id column if it doesn't exist on older installs
    await pool.query(`
      ALTER TABLE orders ADD COLUMN IF NOT EXISTS customer_id INTEGER REFERENCES customers(id) ON DELETE SET NULL;
    `);

    console.log('✅ Database tables ready');
  } catch (err) {
    console.error('❌ DB init error:', err.message);
  }
}

module.exports = initDB;
