-- Sree Vastram Database Schema
-- Run this once on your Neon PostgreSQL database

-- Products table
CREATE TABLE IF NOT EXISTS products (
  id SERIAL PRIMARY KEY,
  name TEXT NOT NULL,
  category TEXT NOT NULL,
  price NUMERIC(10,2) NOT NULL,
  stock INTEGER DEFAULT 0,
  image_url TEXT,
  colors TEXT[],
  sizes TEXT[],
  description TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Orders table
CREATE TABLE IF NOT EXISTS orders (
  id SERIAL PRIMARY KEY,
  customer_name TEXT NOT NULL,
  customer_phone TEXT NOT NULL,
  customer_address TEXT NOT NULL,
  items JSONB NOT NULL,
  total_price NUMERIC(10,2) NOT NULL,
  status TEXT DEFAULT 'pending',
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Sample products (optional seed data)
INSERT INTO products (name, category, price, stock, image_url, colors, sizes, description)
VALUES
  ('Premium Cotton Suit', 'cotton', 1299.00, 50, 'https://image2url.com/images/1763017081285-618612d2-a11e-4ad2-a1cd-f817b4b15fc6.jpg', ARRAY['White','Blue','Pink'], ARRAY['S','M','L','XL'], 'Premium quality cotton suit for all occasions.'),
  ('Elegant Silk Saree', 'sarees', 2499.00, 30, 'https://image2url.com/images/1763090728758-aad2b18c-cb9b-4e15-beb2-ad70632d383b.jpg', ARRAY['Red','Green','Blue'], ARRAY['Free Size'], 'Discover elegant and traditional sarees.'),
  ('Stitched Cotton Suit', 'stitched', 1599.00, 40, 'https://image2url.com/images/1763098828408-234e33cf-97db-4d57-aa87-489d271071fb.jpg', ARRAY['Yellow','Orange','White'], ARRAY['S','M','L','XL'], 'Ready-to-wear stitched cotton suits.'),
  ('Home Decor Set', 'homedecor', 899.00, 25, 'https://image2url.com/images/1763107939866-2c01c161-d0fb-4f29-b665-070cb4d5221b.jpg', ARRAY['Multicolor'], ARRAY['Standard'], 'Beautify your home with handcrafted decor.'),
  ('Customised Jeans', 'customised', 1799.00, 20, 'https://image2url.com/images/1764052391481-55b348b8-4b6d-44e3-ae27-4e6950695c00.jpg', ARRAY['Blue','Black','Grey'], ARRAY['28','30','32','34'], 'Made to match your personality.')
ON CONFLICT DO NOTHING;
