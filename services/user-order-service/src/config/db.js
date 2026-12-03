const { Pool } = require('pg');
const pool = new Pool(process.env.DATABASE_URL ? { connectionString: process.env.DATABASE_URL } : {
 user: process.env.DB_USER, host: process.env.DB_HOST, database: process.env.DB_NAME, password: process.env.DB_PASSWORD, port: process.env.DB_PORT
});
pool.on('error', err => console.error('PostgreSQL pool error:', err.message));
async function connectDB() {
 await pool.query(`
 CREATE TABLE IF NOT EXISTS users (id SERIAL PRIMARY KEY, name VARCHAR(100) NOT NULL, email VARCHAR(150) UNIQUE NOT NULL, password VARCHAR(255) NOT NULL, created_at TIMESTAMPTZ DEFAULT NOW());
 ALTER TABLE users ADD COLUMN IF NOT EXISTS role VARCHAR(20) NOT NULL DEFAULT 'customer';
 ALTER TABLE users ADD COLUMN IF NOT EXISTS approved BOOLEAN NOT NULL DEFAULT true;
 CREATE TABLE IF NOT EXISTS orders (id SERIAL PRIMARY KEY, user_id INTEGER NOT NULL REFERENCES users(id), restaurant_id VARCHAR(100) NOT NULL, items JSONB NOT NULL, total_amount NUMERIC(10,2) NOT NULL, delivery_address TEXT NOT NULL, status VARCHAR(30) DEFAULT 'PLACED', created_at TIMESTAMPTZ DEFAULT NOW());
 ALTER TABLE orders ADD COLUMN IF NOT EXISTS restaurant_owner_id INTEGER REFERENCES users(id);
 ALTER TABLE orders ADD COLUMN IF NOT EXISTS restaurant_name TEXT;
 ALTER TABLE orders ADD COLUMN IF NOT EXISTS restaurant_address TEXT;
 ALTER TABLE orders ADD COLUMN IF NOT EXISTS rider_id INTEGER REFERENCES users(id);
 ALTER TABLE orders ADD COLUMN IF NOT EXISTS idempotency_key VARCHAR(100);
 ALTER TABLE orders ADD COLUMN IF NOT EXISTS breakdown JSONB;
 ALTER TABLE orders ADD COLUMN IF NOT EXISTS updated_at TIMESTAMPTZ DEFAULT NOW();
 CREATE UNIQUE INDEX IF NOT EXISTS order_request_key ON orders(user_id, idempotency_key);
 CREATE INDEX IF NOT EXISTS orders_owner ON orders(restaurant_owner_id, created_at DESC);
 CREATE INDEX IF NOT EXISTS orders_customer ON orders(user_id, created_at DESC);
 CREATE INDEX IF NOT EXISTS orders_rider ON orders(rider_id, status);
 CREATE TABLE IF NOT EXISTS order_events (id BIGSERIAL PRIMARY KEY, order_id INTEGER REFERENCES orders(id), actor_id INTEGER REFERENCES users(id), status VARCHAR(30) NOT NULL, created_at TIMESTAMPTZ DEFAULT NOW());
 CREATE TABLE IF NOT EXISTS outbox (id BIGSERIAL PRIMARY KEY, event JSONB NOT NULL, published_at TIMESTAMPTZ, created_at TIMESTAMPTZ DEFAULT NOW());
 `);
}
module.exports = { pool, connectDB };
