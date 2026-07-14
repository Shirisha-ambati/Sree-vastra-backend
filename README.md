# Sree Vastram Backend API

Express.js REST API for managing products, customers, and orders.

## Features

- Product management (CRUD)
- Customer authentication & profiles
- Order processing & status tracking
- Admin dashboard with statistics
- JWT-based authentication
- 🔒 Security features:
  - Helmet.js for security headers
  - Rate limiting to prevent brute force
  - Input validation & sanitization
  - CORS protection
  - Password hashing with bcrypt
  - Protected routes with JWT middleware

## Setup

### 1. Install Dependencies

```bash
npm install
```

### 2. Environment Variables

Create `.env` file from `.env.example`:

```bash
cp .env.example .env
```

Then edit `.env` with your database credentials:

```
DATABASE_URL=postgresql://user:password@neon.tech:5432/sree_vastram
JWT_SECRET=your_super_secret_key_min_32_characters
PORT=3001
```

### 3. Initialize Database

```bash
node config/initDB.js
```

This creates tables: `customers`, `products`, `orders`

### 4. Seed Sample Data (Optional)

```bash
node seed.js
```

### 5. Start Server

```bash
npm start
```

Server runs at: http://localhost:3001

## API Endpoints

### Authentication

- `POST /api/auth/register` - Customer signup
- `POST /api/auth/login` - Customer/Admin login
- `POST /api/auth/admin-login` - Admin login

### Customers

- `GET /api/customers` - Get all customers (admin)
- `GET /api/customers/profile` - Get own profile (auth required)
- `GET /api/customers/orders` - Get own orders (auth required)
- `PUT /api/customers/profile` - Update profile (auth required)

### Products

- `GET /api/products` - Get all products (public)
- `GET /api/products/:id` - Get single product (public)
- `POST /api/products` - Create product (admin only)
- `PUT /api/products/:id` - Update product (admin only)
- `DELETE /api/products/:id` - Delete product (admin only)

### Orders

- `GET /api/orders` - Get all orders (admin only)
- `POST /api/orders` - Create new order (public/customer)
- `PUT /api/orders/:id/status` - Update order status (admin only)
- `DELETE /api/orders/:id` - Delete order (admin only)

### Stats

- `GET /api/stats` - Dashboard statistics (admin only)

## Database Schema

### Customers

```sql
- id (PK)
- name
- email (unique)
- phone
- password_hash
- address
- created_at
```

### Products

```sql
- id (PK)
- name
- category
- price
- stock
- image_url
- colors (array)
- sizes (array)
- description
- created_at
```

### Orders

```sql
- id (PK)
- customer_id (FK)
- customer_name
- customer_phone
- customer_address
- items (JSON)
- total_price
- status (pending/processing/shipped/delivered/cancelled)
- created_at
```

## Middleware

### `authMiddleware` (auth.js)

- Verifies JWT token
- Checks admin role
- Blocks unauthorized access

### `customerAuth` (customerAuth.js)

- Verifies customer JWT token
- Extracts customer ID from token
- Optional authentication (doesn't block non-auth users)

## Environment

- Node.js 14+
- PostgreSQL (Neon recommended)
- Port: 3001 (configurable)

## 🔒 Security

The backend includes multiple security layers:

- **Helmet.js**: Sets secure HTTP headers (XSS, clickjacking, MIME sniffing protection)
- **Rate Limiting**:
  - General API: 100 requests per 15 minutes
  - Auth endpoints: 5 attempts per 15 minutes
- **Input Validation**: Email, password, phone, and text field validation
- **CORS Protection**: Restricted to whitelisted frontend URLs
- **Password Security**: bcrypt hashing with 10 salt rounds
- **JWT Tokens**: Signed and verified on every protected request
- **Error Handling**: Generic messages in production (no sensitive details leaked)
- **SQL Injection Prevention**: Parameterized queries

**For detailed security practices, see [SECURITY.md](../SECURITY.md)**

## Development

- Auto-restart: `npm run dev` (if nodemon installed)
- Logs: Check console output
- Testing: Use Postman or curl

## Deployment

- Update DATABASE_URL to production database
- Set NODE_ENV=production
- Use strong JWT_SECRET
- Enable HTTPS
